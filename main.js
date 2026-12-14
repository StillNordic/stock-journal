// Stock journal - desktop app (Electron main process)
//
// The whole interface is app/index.html. This file opens it in a window and
// keeps the journal in a folder on this computer: journal.json plus a copy
// from each day in backups/. The default folder is Documents/Stock Journal;
// it can be changed from Setup in the app (for example to a cloud drive folder).
// Runs on Windows, macOS and Linux.

const { app, BrowserWindow, ipcMain, dialog, shell, Menu, nativeTheme } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const SELFTEST = process.env.SJ_SELFTEST || '';           // used only for automated checks
if (SELFTEST && process.env.SJ_USERDATA) app.setPath('userData', process.env.SJ_USERDATA);

const IS_WIN = process.platform === 'win32', IS_MAC = process.platform === 'darwin';
if (IS_WIN) app.setAppUserModelId('app.stockjournal.desktop');
if (!SELFTEST && !app.requestSingleInstanceLock()) app.quit();

// ---------- settings (window size, data folder, last save folder) ----------
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = {};
function readSettings() { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) || {}; } catch { return {}; } }
function writeSettings() {
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch {}
}

// ---------- the journal on disk ----------
const KEEP_DAYS = 30;
const dataDir = () => process.env.SJ_DATA_DIR || settings.dataDir || path.join(app.getPath('documents'), 'Stock Journal');
const dataFile = () => path.join(dataDir(), 'journal.json');
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ensureDir = (dir) => fs.mkdirSync(path.join(dir, 'backups'), { recursive: true });

function isJournal(text) {
  try { const d = JSON.parse(text); return !!d && d.app === 'stock-journal'; } catch { return false; }
}

function saveJournal(text) {
  if (typeof text !== 'string' || text.length > 100 * 1024 * 1024) throw new Error('That is too large to save.');
  if (!isJournal(text)) throw new Error('That is not a Stock journal file.');
  const dir = dataDir(), file = dataFile();
  ensureDir(dir);
  if (fs.existsSync(file)) {
    const current = fs.readFileSync(file, 'utf8');
    if (!isJournal(current)) {
      // Never overwrite a file we can't read: keep it aside first.
      fs.copyFileSync(file, path.join(dir, `journal-unreadable-${Date.now()}.json`));
    } else {
      const daily = path.join(dir, 'backups', `journal-${day()}.json`);
      if (!fs.existsSync(daily)) { fs.writeFileSync(daily, current, 'utf8'); pruneBackups(dir); }
    }
  }
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, file);
}

function pruneBackups(dir) {
  const b = path.join(dir, 'backups');
  const files = fs.readdirSync(b).filter((f) => /^journal-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
  for (const f of files.slice(KEEP_DAYS)) { try { fs.unlinkSync(path.join(b, f)); } catch {} }
}

// ---------- what the page can ask for (see preload.js) ----------
ipcMain.handle('data:load', () => {
  let text = null;
  try { text = fs.readFileSync(dataFile(), 'utf8'); } catch {}
  return { dir: dataDir(), text };
});

ipcMain.handle('data:save', (_e, text) => {
  try { saveJournal(text); return { ok: true }; } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});

ipcMain.on('data:saveSync', (e, text) => {
  try { saveJournal(text); e.returnValue = true; } catch { e.returnValue = false; }
});

ipcMain.handle('data:openDir', () => { ensureDir(dataDir()); return shell.openPath(dataDir()); });

ipcMain.handle('data:chooseDir', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showOpenDialog(win, {
    title: 'Choose a folder for your journal', defaultPath: dataDir(), properties: ['openDirectory', 'createDirectory'],
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  const dir = r.filePaths[0];
  const same = (a, b) => (IS_WIN || IS_MAC ? a.toLowerCase() === b.toLowerCase() : a === b);
  if (same(path.resolve(dir), path.resolve(dataDir()))) return { canceled: true };
  const target = path.join(dir, 'journal.json');

  if (fs.existsSync(target)) {
    const c = await dialog.showMessageBox(win, {
      type: 'question', buttons: ['Use that journal', 'Cancel'], defaultId: 0, cancelId: 1, title: 'Stock journal',
      message: 'This folder already has a journal.',
      detail: 'Switch to the journal in this folder? Your current journal stays where it is.',
    });
    if (c.response !== 0) return { canceled: true };
    const text = fs.readFileSync(target, 'utf8');
    if (!isJournal(text)) return { error: "The journal.json in that folder can't be read." };
    settings.dataDir = dir; writeSettings();
    return { dir, loaded: true, text };
  }

  try {
    ensureDir(dir);
    if (fs.existsSync(dataFile())) fs.copyFileSync(dataFile(), target);
    const oldBackups = path.join(dataDir(), 'backups');
    if (fs.existsSync(oldBackups)) {
      for (const f of fs.readdirSync(oldBackups)) {
        const to = path.join(dir, 'backups', f);
        if (!fs.existsSync(to)) fs.copyFileSync(path.join(oldBackups, f), to);
      }
    }
  } catch {
    return { error: "Couldn't copy your journal to that folder." };
  }
  settings.dataDir = dir; writeSettings();
  return { dir, loaded: false };
});

ipcMain.handle('file:save', async (e, { name, data }) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const base = path.basename(String(name || 'stock-journal.txt'));
  const ext = path.extname(base).slice(1).toLowerCase();
  const filters = { html: [{ name: 'Web page', extensions: ['html'] }], json: [{ name: 'JSON', extensions: ['json'] }], csv: [{ name: 'CSV', extensions: ['csv'] }] }[ext] || [];
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(settings.lastSaveDir || app.getPath('downloads'), base), filters });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, String(data), 'utf8');
  settings.lastSaveDir = path.dirname(r.filePath); writeSettings();
  return true;
});

// Light or dark: the page tells us, so the window frame and background match.
const BG = { dark: '#0c0d0f', light: '#f5f5f2' };
const THEMES = ['dark', 'light', 'system'];
const lookNow = () => (nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
ipcMain.on('app:theme', (e, { theme, look } = {}) => {
  if (!THEMES.includes(theme)) return;
  nativeTheme.themeSource = theme;
  const w = BrowserWindow.fromWebContents(e.sender);
  if (w) w.setBackgroundColor(BG[look === 'light' ? 'light' : 'dark']);
  if (settings.theme !== theme) { settings.theme = theme; writeSettings(); }
});

ipcMain.handle('app:html', () => fs.readFileSync(path.join(__dirname, 'app', 'index.html'), 'utf8'));

// ---------- window ----------
let win = null;
function createWindow() {
  const b = settings.bounds || { width: 1320, height: 880 };
  nativeTheme.themeSource = THEMES.includes(settings.theme) ? settings.theme : 'dark';
  win = new BrowserWindow({
    ...b, minWidth: 380, minHeight: 520, show: false, backgroundColor: BG[lookNow()], title: 'Stock journal',
    icon: path.join(__dirname, 'build', IS_WIN ? 'icon.ico' : 'icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  if (settings.maximized && !SELFTEST) win.maximize();
  win.once('ready-to-show', () => { if (!SELFTEST) win.show(); });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // Links to websites open in the normal browser; the app window never leaves the journal.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); }
  });
  win.on('close', () => {
    settings.maximized = win.isMaximized();
    if (!win.isMaximized() && !win.isMinimized()) settings.bounds = win.getBounds();
    writeSettings();
  });
  if (SELFTEST) runSelfTest();
}

function buildMenu() {
  const run = (js) => (_item, w) => { if (w) w.webContents.executeJavaScript(js).catch(() => {}); };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(IS_MAC ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [
      { label: 'New trade', accelerator: 'CmdOrCtrl+N', click: run("document.getElementById('addBtn').click()") },
      { label: 'Open data folder', click: () => { ensureDir(dataDir()); shell.openPath(dataDir()); } },
      ...(IS_MAC ? [{ type: 'separator' }, { role: 'close' }] : [{ type: 'separator' }, { role: 'quit', label: 'Quit' }]) ] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { label: 'Help', submenu: [{ label: 'How it works', click: run("document.getElementById('guideLink').click()") }] },
  ]));
}

// ---------- automated check (only when SJ_SELFTEST names a script) ----------
function runSelfTest() {
  win.webContents.once('did-finish-load', async () => {
    let out;
    try {
      const script = fs.readFileSync(SELFTEST, 'utf8');
      await new Promise((r) => setTimeout(r, 800));
      out = await win.webContents.executeJavaScript(script);
      if (process.env.SJ_SHOT) {
        win.setContentSize(1280, 860);
        await new Promise((r) => setTimeout(r, 600));
        fs.writeFileSync(process.env.SJ_SHOT, (await win.webContents.capturePage()).toPNG());
      }
    } catch (err) { out = { error: String(err && err.stack || err) }; }
    process.stdout.write('SELFTEST ' + JSON.stringify(out) + '\n');
    app.exit(0);
  });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
app.whenReady().then(() => { settings = readSettings(); buildMenu(); createWindow(); });
app.on('window-all-closed', () => app.quit());
