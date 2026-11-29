const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', (channel, ...args) => ipcRenderer.invoke(channel, ...args));
