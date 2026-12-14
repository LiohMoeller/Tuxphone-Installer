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
const events = new (require("node:events").EventEmitter)();
const plugin = new (require("./plugin").TuxPhone)(events);
let win,
  busy = false,
  selected,
  plan,
  dir;
async function cleanup() {
  plan = null;
  if (dir) await fs.rm(dir, { recursive: true, force: true });
  dir = null;
}
async function action(op, input = {}) {
  if (op === "profiles")
    return { mode: "profiles", profiles: profiles.map(describe) };
  if (op === "scan") {
    await cleanup();
    selected = null;
    selected = await plugin.detect();
    if (selected.mode === "fastboot" && !selected.identified)
      return {
        mode: "choose",
        serial: selected.serial,
        profiles: profiles.map(describe),
      };
    return selected;
  }
  if (
    op === "select" &&
    selected?.mode === "fastboot" &&
    !selected.identified &&
    !selected.profile
  ) {
    const candidate = profiles.find((p) => p.codename === input.codename);
    if (!candidate) throw Error("model");
    await plugin.same(selected.serial);
    selected.profile = describe(candidate);
    if (!selected.profile.available) selected.mode = "unavailable";
    return selected;
  }
  requireInstaller(selected?.profile);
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
      message: "OnePlus 6 · " + selected.serial,
      detail: de
        ? "Die Entsperrung löscht alle Daten. Bestätige anschliessend am Telefon."
        : "Unlocking erases all data. Confirm on the phone afterwards.",
    });
    if (answer.response !== 1)
      return { mode: "locked", serial: selected.serial };
    await plugin.unlock(selected.serial);
    selected = null;
    return { mode: "unlocked" };
  }
  if (
    op === "releases" &&
    selected?.mode === "fastboot" &&
    input.model === "OnePlus 6" &&
    typeof input.boot === "boolean"
  ) {
    await cleanup();
    await plugin.same(selected.serial);
    selected.releases = await images.releases();
    return {
      mode: "releases",
      serial: selected.serial,
      versions: selected.releases,
      boot: input.boot,
    };
  }
  if (
    op === "prepare" &&
    selected?.mode === "fastboot" &&
    input.model === "OnePlus 6" &&
    typeof input.boot === "boolean"
  ) {
    await cleanup();
    const tag = images.selectedTag(selected.releases, input.tag);
    const state = await plugin.inspect(selected.serial, input.boot);
    if (state.locked) {
      selected.locked = true;
      return { mode: "locked", serial: selected.serial };
    }

    dir = await fs.mkdtemp(path.join(app.getPath("temp"), "tuxphone-"));
    const files = await images.prepare(dir, tag, input.boot, (...args) =>
      events.emit("step", ...args),
    );
    await plugin.same(state.serial);
    plan = { state, files, tag };
    return { mode: "ready", ...state, tag };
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
      message: "OnePlus 6 · " + state.serial + " · " + tag,
      detail:
        (de
          ? "Alle Daten gehen verloren. Nur bei sichtbarem Fastboot-Menü fortfahren."
          : "All data will be lost. Continue only with the Fastboot menu visible.") +
        "\n" +
        (state.slot ? "U-Boot → boot_" + state.slot + "\n" : "") +
        "dtbo · userdata",
    });
    if (answer.response !== 1) return { mode: "ready", ...state, tag };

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
      if (busy) e.preventDefault();
    });
    win.on("closed", () => cleanup().finally(() => app.quit()));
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
        return await action(op, input);
      } catch (err) {
        selected = null;
        await cleanup().catch(() => {});
        return {
          mode: "error",
          reason: err.message.slice(-500),
          partial: op === "install" || op === "unlock",
        };
      } finally {
        busy = false;
        powerSaveBlocker.stop(id);
      }
    });
    win.loadFile(path.join(__dirname, "index.html"));
  });
