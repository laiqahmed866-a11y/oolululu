const { contextBridge, ipcRenderer } = require('electron');

// Sirf apne handlers ke channels allowed hain.
const ALLOWED = /^(repo|item|pr|settings|app|dash):[A-Za-z]+$/;

contextBridge.exposeInMainWorld('api', (channel, ...args) => {
  if (!ALLOWED.test(String(channel))) return Promise.resolve({ ok: false, error: 'Channel allowed nahi.' });
  return ipcRenderer.invoke(channel, ...args);
});
