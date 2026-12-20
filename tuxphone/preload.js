const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("installer", {
  locale: process.argv.find(arg => arg.startsWith("--installer-locale="))?.split("=")[1],
  call: (op, input) => ipcRenderer.invoke("wizard", op, input),
  output: (callback) => ipcRenderer.on("flash-output", (_, line) => callback(line)),
  progress: (callback) =>
    ipcRenderer.on("progress", (_, key, n, params) => callback(key, n, params)),
});
