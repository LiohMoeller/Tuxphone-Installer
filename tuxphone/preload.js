const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("installer", {
  call: (op, input) => ipcRenderer.invoke("wizard", op, input),
  progress: (callback) =>
    ipcRenderer.on("progress", (_, key, n) => callback(key, n)),
});
