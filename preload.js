// The only things the journal page can ask the app to do.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stockjournal', {
  load: () => ipcRenderer.invoke('data:load'),
  save: (text) => ipcRenderer.invoke('data:save', String(text)),
  saveSync: (text) => ipcRenderer.sendSync('data:saveSync', String(text)),
  openDir: () => ipcRenderer.invoke('data:openDir'),
  chooseDir: () => ipcRenderer.invoke('data:chooseDir'),
  saveFile: (name, data) => ipcRenderer.invoke('file:save', { name: String(name), data: String(data) }),
  appHTML: () => ipcRenderer.invoke('app:html'),
  setTheme: (theme, look) => ipcRenderer.send('app:theme', { theme: String(theme), look: String(look) }),
});
