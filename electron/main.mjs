// Duck Player: the Windows client that opens the published Duck site and runs the games.
import path from "node:path";

import { app, BrowserWindow, Menu, shell } from "electron";

const __dirname = import.meta.dirname;

const SITE = "https://duckworld-social-arcade.lovable.app";
const START = `${SITE}/jogos`;
// The site reads this marker in the user agent to allow games (src/lib/client-gate.ts).
const UA_MARKER = `DuckClient/${app.getVersion()}`;

app.userAgentFallback = `${app.userAgentFallback} ${UA_MARKER}`;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: "#16a34a",
    title: "Duck Player",
    icon: path.join(__dirname, "icon.png"),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  void win.loadURL(START);
  win.webContents.on("did-fail-load", (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    void win.loadFile(path.join(__dirname, "offline.html"));
  });
}

app.on("web-contents-created", (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    const own = `${URL.parse(contents.getURL())?.origin}/`;
    if (url === "about:blank" || url.startsWith(own) || url.startsWith(`blob:${own}`)) return { action: "allow" };
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
});

if (!app.requestSingleInstanceLock()) app.exit(0);
app.on("second-instance", () => {
  const [win] = BrowserWindow.getAllWindows();
  if (win?.isMinimized()) win.restore();
  win?.focus();
});
app.on("window-all-closed", () => app.quit());
// No top-level await here: Electron holds "ready" until this module has finished loading.
void app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
});
