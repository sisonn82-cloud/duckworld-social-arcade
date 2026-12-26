// Duck Studio desktop launcher. The editor UI is currently served by the Duck website.
import path from "node:path";
import { app, BrowserWindow, Menu, shell } from "electron";

const root = import.meta.dirname;
const SITE = "https://duckworld-social-arcade.lovable.app";
const START = `${SITE}/studio`;
const UA_MARKER = `DuckStudio/${app.getVersion()}`;
app.userAgentFallback = `${app.userAgentFallback} ${UA_MARKER}`;

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1024, minHeight: 680,
    backgroundColor: "#16a34a", title: "Duck Studio",
    icon: path.join(root, "icon.png"), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  void win.loadURL(START);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(SITE + "/")) return { action: "allow" };
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith(SITE + "/")) return;
    event.preventDefault();
    if (/^https?:/.test(url)) void shell.openExternal(url);
  });
  win.webContents.on("did-fail-load", (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    void win.loadFile(path.join(root, "offline.html"));
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  void app.whenReady().then(() => { Menu.setApplicationMenu(null); createWindow(); });
}
