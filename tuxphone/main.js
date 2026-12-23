const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  powerSaveBlocker,
} = require("electron");
const fs = require("node:fs/promises"),
  path = require("node:path");
const { isListed, publicProfiles, requireInstaller } = require("./profiles");
const { dialogText, versionLabel, resolveLocale } = require("./i18n");
const images = require("./image");
const { createWorkspace } = require("./storage");
const events = new (require("node:events").EventEmitter)();
const plugin = new (require("./plugin").TuxPhone)(events);
let win,
  busy = false,
  download,
  selected,
  plan,
  dir,
  cached,
  workspace,
  quitting = false;
async function cleanup() {
  plan = null;
  cached = null;
  workspace = null;
  if (dir) await fs.rm(dir, { recursive: true, force: true, maxRetries: 3 });
  dir = null;
}
function scanView() {
  if (selected.mode === "fastboot" && !selected.identified)
    return { mode: "choose", platform: selected.platform, profiles: selected.candidates.filter(isListed) };
  return selected;
}
const connectionIssues = new Set([
  "noDevice", "multipleDevices", "adbUnauthorized", "adbOffline",
  "usbPermission", "waitingFastboot", "device",
]);
async function action(op, input = {}) {
  if (op === "profiles")
    return { mode: "profiles", profiles: publicProfiles() };
  if (op === "scan") {
    plan = null;
    selected = null;
    selected = await plugin.scan();
    return scanView();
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
    if (!candidate || !isListed(candidate)) throw Error("model");
    await plugin.same(selected.serial);
    selected.profile = candidate;
    if (!selected.profile.available) selected.mode = "unavailable";
    return selected;
  }
  requireInstaller(selected?.profile);
  const { name, codename: code } = selected.profile;
  if (op === "adb" && selected?.mode === "adb") {
    const serial = selected.serial;
    await plugin.reboot(serial);
    selected = null;
    selected = await plugin.waitForFastboot(serial);
    return scanView();
  }
  if (
    op === "unlock" &&
    selected?.mode === "fastboot" &&
    selected.locked &&
    input.confirm === "UNLOCK"
  ) {
    const locale = resolveLocale(input.locale);
    const answer = await dialog.showMessageBox(win, {
      type: "warning",
      defaultId: 0,
      cancelId: 0,
      ...dialogText(locale, "unlock"),
      message: name + " · " + code,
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
    plan = null;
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
    plan = null;
    const tag = images.selectedTag(selected.releases, input.tag, code);
    const state = await plugin.inspect(selected.serial, input.boot, code);
    if (state.locked) {
      selected.locked = true;
      return { mode: "locked", serial: selected.serial };
    }

    const controller = new AbortController();
    download = { controller, locale: resolveLocale(input.locale), pending: null };
    const signal = controller.signal;
    const progress = (...args) => events.emit("step", ...args);
    // A workspace belongs to exactly one model, release and boot choice.
    // Retain incomplete parts for a retry in this session too.
    if (workspace && (workspace.tag !== tag || workspace.code !== code ||
        workspace.boot !== input.boot)) await cleanup();
    if (cached) {
      try {
        await images.verifyPrepared(cached.files, code, input.boot, progress, signal);
      } catch (error) {
        signal.throwIfAborted();
        await cleanup();
      }
    }
    if (!cached) {
      if (!dir) {
        dir = await createWorkspace(app.getPath("home"), app.getPath("temp"));
        workspace = { tag, code, boot: input.boot };
      }
      const files = await images.prepare(dir, tag, input.boot, progress, code, signal);
      signal.throwIfAborted();
      cached = { files, tag, code, boot: input.boot };
    }
    const files = cached.files;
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
    const locale = resolveLocale(input.locale);
    const answer = await dialog.showMessageBox(win, {
      type: "warning",
      defaultId: 0,
      cancelId: 0,
      ...dialogText(locale, "install"),
      message: name + " · " + versionLabel(locale, tag),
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
        additionalArguments: ["--installer-locale=" + resolveLocale(
          app.getPreferredSystemLanguages()[0] || app.getSystemLocale(), app.getSystemLocale(),
        )],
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
      const { locale } = task;
      task.pending = dialog
        .showMessageBox(win, {
          type: "question",
          defaultId: 0,
          cancelId: 0,
          ...dialogText(locale, "abort"),
        })
        .then(({ response }) => {
          if (response === 1) task.controller.abort();
        })
        .catch(() => {})
        .finally(() => {
          task.pending = null;
        });
    });
    // Keep Electron alive until the asynchronous session cleanup completes.
    app.on("window-all-closed", () => {});
    app.on("before-quit", (event) => {
      if (quitting) return;
      event.preventDefault();
      if (!win.isDestroyed()) win.close();
    });
    win.on("closed", async () => {
      try {
        await cleanup();
      } catch (err) {
        dialog.showErrorBox("TuxPhone Installer", err.message);
      } finally {
        quitting = true;
        app.quit();
      }
    });
    events.on("output", (line) => {
      if (!win.isDestroyed()) win.webContents.send("flash-output", line);
    });
    let last = -1, lastKey = "";
    events.on("step", (key, n, params) => {
      if (n !== last || key !== lastKey || params) {
        last = n;
        lastKey = key;
        if (!win.isDestroyed()) win.webContents.send("progress", key, n, params);
      }
    });
    ipcMain.handle("wizard", async (e, op, input) => {
      if (busy || e.senderFrame !== win.webContents.mainFrame)
        throw Error("busy");
      busy = true;
      last = -1;
      lastKey = "";
      const id = powerSaveBlocker.start("prevent-app-suspension");
      try {
        const { serial, releases, candidates, ...view } = await action(
          op,
          input,
        );
        return view;
      } catch (err) {
        const retryPrepare = op === "prepare" && err.message === "networkUnavailable" && !download?.controller.signal.aborted;
        if (!retryPrepare) selected = null;
        plan = null;
        if (["scan", "adb"].includes(op) && connectionIssues.has(err.message))
          return { mode: "connect", issue: err.message };
        // Keep same-release partial or verified downloads on recoverable errors.
        // Explicit cancellation and exit still remove the entire workspace.
        return {
          mode: "error",
          reason:
            err.code === "ENOSPC" || /^ENOSPC:/.test(err.message)
              ? "noSpace"
              : err.message.slice(-500),
          partial: op === "install" || op === "unlock",
          ...(retryPrepare ? { retryPrepare: { model: input.model, boot: input.boot, tag: input.tag } } : {}),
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
