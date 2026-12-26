// Duck Client desktop shell.
// Games are opened through duck://play/<gameId>; the local runtime is a separate component.
import path from "node:path";
import { app, BrowserWindow, Menu, session, shell } from "electron";

const root = import.meta.dirname;
const SITE = "https://duckworld-social-arcade.lovable.app";
const SITE_ORIGIN = new URL(SITE).origin;
const UA_MARKER = `DuckClient/${app.getVersion()}`;
const GAME_ID = /^[a-zA-Z0-9_-]{1,80}$/;

let mainWindow;
let pendingGameId = null;

app.userAgentFallback = `${app.userAgentFallback} ${UA_MARKER}`;
app.commandLine.appendSwitch("autoplay-policy", "user-gesture-required");

function parseGameLink(raw) {
  if (typeof raw !== "string" || !raw.startsWith("duck://")) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "duck:" || url.hostname !== "play") return null;
    const gameId = url.pathname.split("/").filter(Boolean)[0];
    return gameId && GAME_ID.test(gameId) ? gameId : null;
  } catch {
    return null;
  }
}

function routeGame(gameId) {
  if (!GAME_ID.test(gameId)) return;
  if (!mainWindow || mainWindow.isDestroyed()) {
    pendingGameId = gameId;
    return;
  }
  // Opens the game's Duck page. Actual execution must be provided by the local runtime.
  void mainWindow.loadURL(`${SITE}/jogar/${encodeURIComponent(gameId)}`);
}

function handleProtocolArgs(argv) {
  const link = argv.find((arg) => typeof arg === "string" && arg.startsWith("duck://"));
  const gameId = parseGameLink(link);
  if (gameId) routeGame(gameId);
}

function isInternalUrl(raw) {
  try {
    return new URL(raw).origin === SITE_ORIGIN;
  } catch {
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 720,
    minWidth: 800,
    minHeight: 540,
    show: false,
    backgroundColor: "#16a34a",
    title: "Duck Client",
    icon: path.join(root, "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
      spellcheck: false,
      backgroundThrottling: true,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternalUrl(url)) return { action: "allow" };
    if (/^https:\/\//i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (isInternalUrl(url)) return;
    event.preventDefault();
    if (/^https:\/\//i.test(url)) void shell.openExternal(url);
  });
  mainWindow.webContents.on("did-fail-load", (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3 || !mainWindow || mainWindow.isDestroyed()) return;
    void mainWindow.loadFile(path.join(root, "offline.html"));
  });
  mainWindow.webContents.on("render-process-gone", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      void mainWindow.loadFile(path.join(root, "offline.html"));
    }
  });
  mainWindow.on("closed", () => { mainWindow = null; });

  void mainWindow.loadURL(`${SITE}/jogos`).then(() => {
    if (pendingGameId) {
      const gameId = pendingGameId;
      pendingGameId = null;
      routeGame(gameId);
    }
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAsDefaultProtocolClient("duck");
  app.on("second-instance", (_event, argv) => {
    handleProtocolArgs(argv);
    if (mainWindow?.isMinimized()) mainWindow.restore();
    mainWindow?.focus();
  });
  app.on("open-url", (event, url) => {
    event.preventDefault();
    const gameId = parseGameLink(url);
    if (gameId) routeGame(gameId);
  });
  app.on("window-all-closed", () => app.quit());
  void app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    // Keep Chromium's disk cache bounded for older computers.
    await session.defaultSession.setCacheSize(48 * 1024 * 1024);
    createWindow();
    handleProtocolArgs(process.argv);
  });
}
