const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  powerSaveBlocker,
} = require("electron");
const fs = require("node:fs/promises"),
  path = require("node:path");
const { profiles, describe, requireInstaller } = require("./profiles");
const images = require("./image");
const { createWorkspace } = require("./storage");
const events = new (require("node:events").EventEmitter)();
const plugin = new (require("./plugin").TuxPhone)(events);
let win,
  busy = false,
  download,
  selected,
  plan,
  dir;
async function cleanup() {
  plan = null;
  if (dir) await fs.rm(dir, { recursive: true, force: true, maxRetries: 3 });
  dir = null;
}
async function action(op, input = {}) {
  if (op === "profiles")
    return { mode: "profiles", profiles: profiles.map(describe) };
  if (op === "scan") {
    await cleanup();
    selected = null;
    selected = await plugin.scan();
    if (selected.mode === "fastboot" && !selected.identified)
      return {
        mode: "choose",
        platform: selected.platform,
        profiles: selected.candidates,
      };
    return selected;
  }
  if (
    op === "select" &&
    selected?.mode === "fastboot" &&
    !selected.identified &&
    !selected.profile
  ) {
    const candidate = selected.candidates.find(
      (p) => p.codename === input.codename,
    );
    if (!candidate) throw Error("model");
    await plugin.same(selected.serial);
    selected.profile = candidate;
    if (!selected.profile.available) selected.mode = "unavailable";
    return selected;
  }
  requireInstaller(selected?.profile);
  const { name, codename: code } = selected.profile;
  if (op === "adb" && selected?.mode === "adb") {
    await plugin.reboot(selected.serial);
    selected = null;
    return { mode: "connect" };
  }
  if (
    op === "unlock" &&
    selected?.mode === "fastboot" &&
    selected.locked &&
    input.confirm === "UNLOCK"
  ) {
    const de = input.de === true;
    const answer = await dialog.showMessageBox(win, {
      type: "warning",
      defaultId: 0,
      cancelId: 0,
      buttons: de
        ? ["Abbrechen", "Entsperren und Daten löschen"]
        : ["Cancel", "Unlock and erase data"],
      message: name + " · " + code,
      detail: de
        ? "Die Entsperrung löscht alle Daten. Bestätige anschliessend am Telefon."
        : "Unlocking erases all data. Confirm on the phone afterwards.",
    });
    if (answer.response !== 1)
      return { mode: "locked", serial: selected.serial };
    await plugin.unlock(selected.serial, code);
    selected = null;
    return { mode: "unlocked" };
  }
  if (
    op === "releases" &&
    selected?.mode === "fastboot" &&
    input.model === name &&
    typeof input.boot === "boolean"
  ) {
    await cleanup();
    await plugin.same(selected.serial);
    await plugin.checkProduct(selected.serial, code);
    selected.releases = await images.releases(undefined, code);
    return {
      mode: "releases",
      serial: selected.serial,
      profile: selected.profile,
      versions: selected.releases,
      boot: input.boot,
    };
  }
  if (
    op === "prepare" &&
    selected?.mode === "fastboot" &&
    input.model === name &&
    typeof input.boot === "boolean"
  ) {
    await cleanup();
    const tag = images.selectedTag(selected.releases, input.tag, code);
    const state = await plugin.inspect(selected.serial, input.boot, code);
    if (state.locked) {
      selected.locked = true;
      return { mode: "locked", serial: selected.serial };
    }

    dir = await createWorkspace(app.getPath("home"), app.getPath("temp"));
    const controller = new AbortController();
    download = { controller, de: input.de === true, pending: null };
    const files = await images.prepare(
      dir,
      tag,
      input.boot,
      (...args) => events.emit("step", ...args),
      code,
      controller.signal,
    );
    controller.signal.throwIfAborted();
    await plugin.same(state.serial);
    plan = { state, files, tag };
    return { mode: "ready", profile: selected.profile, ...state, tag };
  }
  if (
    op === "install" &&
    plan &&
    input.confirm === "FLASH" &&
    input.backup === true
  ) {
    const { state, files, tag } = plan;
    const de = input.de === true;
    const answer = await dialog.showMessageBox(win, {
      type: "warning",
      defaultId: 0,
      cancelId: 0,
      buttons: de
        ? ["Abbrechen", "Alle Daten löschen und installieren"]
        : ["Cancel", "Erase all data and install"],
      message: name + " · " + tag.replace(/^oneplus6-preview-/, "Preview ").replace(/^oneplus6-stable-/, "Stable "),
      detail: de
        ? "Alle Daten auf dem Telefon werden gelöscht. Fahre nur fort, wenn das Fastboot-Menü auf dem Telefon sichtbar ist."
        : "All data on the phone will be erased. Continue only if the Fastboot menu is visible on the phone.",
    });
    if (answer.response !== 1)
      return { mode: "ready", profile: selected.profile, ...state, tag };

    plan = null;
    await plugin.action__install(state, files);
    await cleanup();
    return { mode: "done" };
  }
  throw Error("device");
}
if (!app.requestSingleInstanceLock()) app.quit();
else
  app.whenReady().then(() => {
    win = new BrowserWindow({
      width: 840,
      useContentSize: true,
      backgroundColor: "#090e1a",
      icon: path.join(__dirname, "icons", "icon.png"),
      height: 620,
      minWidth: 600,
      minHeight: 550,
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.on("close", (e) => {
      if (!busy) return;
      e.preventDefault();
      const task = download;
      if (!task || task.pending || task.controller.signal.aborted) return;
      const { de } = task;
      task.pending = dialog
        .showMessageBox(win, {
          type: "question",
          defaultId: 0,
          cancelId: 0,
          buttons: de
            ? ["Weiter herunterladen", "Abbrechen und beenden"]
            : ["Continue downloading", "Cancel and quit"],
          message: de ? "Download abbrechen?" : "Cancel download?",
          detail: de
            ? "Der laufende Download wird abgebrochen und die temporären Dateien werden gelöscht."
            : "The download will stop and temporary files will be deleted.",
        })
        .then(({ response }) => {
          if (response === 1) task.controller.abort();
        })
        .catch(() => {})
        .finally(() => {
          task.pending = null;
        });
    });
    win.on("closed", () => cleanup().finally(() => app.quit()));
    events.on("output", (line) => {
      if (!win.isDestroyed()) win.webContents.send("flash-output", line);
    });
    let last = -1;
    events.on("step", (key, n) => {
      if (n !== last) {
        last = n;
        win.webContents.send("progress", key, n);
      }
    });
    ipcMain.handle("wizard", async (e, op, input) => {
      if (busy || e.senderFrame !== win.webContents.mainFrame)
        throw Error("busy");
      busy = true;
      last = -1;
      const id = powerSaveBlocker.start("prevent-app-suspension");
      try {
        const { serial, releases, candidates, ...view } = await action(
          op,
          input,
        );
        return view;
      } catch (err) {
        selected = null;
        await cleanup().catch(() => {});
        return {
          mode: "error",
          reason:
            err.code === "ENOSPC" || /^ENOSPC:/.test(err.message)
              ? "noSpace"
              : err.message.slice(-500),
          partial: op === "install" || op === "unlock",
        };
      } finally {
        // A download can finish while the confirmation dialog is still open.
        if (download?.pending) await download.pending;
        const quit = download?.controller.signal.aborted;
        download = null;
        if (quit) {
          await cleanup().catch(() => {});
        }
        busy = false;
        powerSaveBlocker.stop(id);
        if (quit) win.close();
      }
    });
    win.loadFile(path.join(__dirname, "index.html"));
  });
