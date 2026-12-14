const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("installer", {
  call: (op, input) => ipcRenderer.invoke("wizard", op, input),
  output: (callback) => ipcRenderer.on("flash-output", (_, line) => callback(line)),
  progress: (callback) =>
    ipcRenderer.on("progress", (_, key, n) => callback(key, n)),
});
