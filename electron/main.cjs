// ConsentLab desktop shell (Electron).
// Loads the built Vite SPA from dist/ and keeps ALL progress data in a
// portable folder when the app runs portably (next to the executable),
// so the whole app + progress can live on a USB stick.
const { app, BrowserWindow, shell, Menu } = require('electron')
const path = require('path')
const fs = require('fs')

app.setName('ConsentLab')

// --- Portable data folder ---------------------------------------------------
// electron-builder's "portable" (Windows) target sets PORTABLE_EXECUTABLE_DIR.
// A Linux AppImage sets APPIMAGE to the path of the .AppImage file — when that
// folder is writable we keep progress in a ConsentLab-data folder next to the
// AppImage, so app + progress live on a USB stick just like on Windows.
// We also treat "a ConsentLab-data folder already sitting next to the exe"
// as portable (covers zip/manual distribution after first run).
// Installed builds fall through to the normal per-user location
// (%APPDATA% on Windows, ~/.config on Linux).
const exeDir = path.dirname(process.execPath)
function isWritableDir(dir) {
  try {
    fs.accessSync(dir, fs.constants.W_OK)
    return true
  } catch {
    return false
  }
}
const appImageDir = process.env.APPIMAGE ? path.dirname(process.env.APPIMAGE) : null
const portableRoot =
  process.env.PORTABLE_EXECUTABLE_DIR ||
  (appImageDir && isWritableDir(appImageDir) ? appImageDir : null) ||
  (fs.existsSync(path.join(exeDir, 'ConsentLab-data')) ? exeDir : null)
if (portableRoot) {
  app.setPath('userData', path.join(portableRoot, 'ConsentLab-data'))
}

const DEV_URL = process.env.VITE_DEV_SERVER_URL

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#020617', // slate-950, matches the app chrome (no white flash)
    title: 'ConsentLab',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  })
  Menu.setApplicationMenu(null) // clean chrome; Chromium keeps Ctrl+C/V/etc. working
  if (DEV_URL) {
    win.loadURL(DEV_URL)
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
  // External links (Field Guide sources, docs) open in the default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  return win
}

// One window only: a second launch focuses the existing one.
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })
  app.whenReady().then(() => {
    createWindow()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
