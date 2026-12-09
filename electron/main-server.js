const { app, BrowserWindow, Tray, Menu, ipcMain, shell, clipboard } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');

// Log file configuration
process.on('uncaughtException', (err) => {
  try {
    fs.appendFileSync(path.join(app ? app.getPath('userData') : process.cwd(), 'crash.log'), `uncaughtException: ${err.stack || err}\n`);
  } catch (e) {}
  console.error('[ITAM Agent Crash]', err);
});

process.on('unhandledRejection', (err) => {
  try {
    fs.appendFileSync(path.join(app ? app.getPath('userData') : process.cwd(), 'crash.log'), `unhandledRejection: ${err.stack || err}\n`);
  } catch (e) {}
  console.error('[ITAM Agent UnhandledRejection]', err);
});

// Single instance lock - chỉ cho phép 1 agent server chạy
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;
let serverProcess = null;
let tray = null;
let isQuitting = false;
const PORT = 3001;
const startTime = Date.now();
let activeDbPath = 'C:\\Program Files\\ITAM\\database\\itam.db';

// Tự khởi chạy cùng Windows khi mở máy để bảo đảm server chạy 24/7
try {
  app.setLoginItemSettings({
    openAtLogin: true,
    path: process.execPath
  });
} catch (e) {}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

function getNetworkIPs() {
  const interfaces = os.networkInterfaces();
  const results = [];
  
  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        // Lấy các card mạng IPv4 thực tế
        results.push({
          iface: name,
          ip: addr.address
        });
      }
    }
  }

  // Sắp xếp ưu tiên các dải IP LAN nội bộ thông dụng (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
  results.sort((a, b) => {
    const isPrivateA = /^192\.168\.|^10\.|^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(a.ip);
    const isPrivateB = /^192\.168\.|^10\.|^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(b.ip);
    if (isPrivateA && !isPrivateB) return -1;
    if (!isPrivateA && isPrivateB) return 1;
    return 0;
  });

  if (results.length === 0) {
    results.push({ iface: 'Localhost', ip: '127.0.0.1' });
  }

  return results;
}

function findNodeExecutable(appDir) {
  // 1. Kiểm tra node.exe đính kèm trong thư mục app/electron
  const bundledNode = path.join(appDir, 'electron', 'node.exe');
  if (fs.existsSync(bundledNode)) return bundledNode;
  
  // 2. Kiểm tra node.exe trong process.resourcesPath
  const resourceNode = path.join(process.resourcesPath, 'node.exe');
  if (fs.existsSync(resourceNode)) return resourceNode;

  // 3. Sử dụng node hệ thống
  return 'node';
}

function prepareDatabase(appDir) {
  const preferredDir = 'C:\\Program Files\\ITAM\\database';
  const preferredDbPath = path.join(preferredDir, 'itam.db');

  // Ưu tiên cài đặt và lưu cơ sở dữ liệu vào C:\Program Files\ITAM\database\itam.db
  try {
    if (!fs.existsSync(preferredDir)) {
      fs.mkdirSync(preferredDir, { recursive: true });
    }
    if (!fs.existsSync(preferredDbPath)) {
      const candidates = [
        path.join(appDir, 'prisma', 'dev.db'),
        path.join(appDir, 'prisma', 'prisma', 'dev.db'),
        path.join(process.resourcesPath, 'app', 'prisma', 'dev.db'),
      ];
      for (const src of candidates) {
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, preferredDbPath);
          console.log(`[ITAM Agent] Đã khởi tạo cơ sở dữ liệu từ ${src} sang ${preferredDbPath}`);
          break;
        }
      }
    }
    if (fs.existsSync(preferredDbPath)) {
      activeDbPath = preferredDbPath;
      return 'file:' + preferredDbPath.replace(/\\/g, '/');
    }
  } catch (err) {
    console.warn('[ITAM Agent] Không thể tạo thư mục C:\\Program Files\\ITAM\\database, chuyển sang userData:', err);
  }

  // Fallback nếu không có quyền ghi C:\Program Files
  try {
    const userDataPath = app.getPath('userData');
    const dbDir = path.join(userDataPath, 'database');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    const targetDbPath = path.join(dbDir, 'itam.db');
    if (!fs.existsSync(targetDbPath)) {
      const candidates = [
        path.join(appDir, 'prisma', 'dev.db'),
        path.join(appDir, 'prisma', 'prisma', 'dev.db'),
      ];
      for (const src of candidates) {
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, targetDbPath);
          break;
        }
      }
    }
    activeDbPath = targetDbPath;
    return 'file:' + targetDbPath.replace(/\\/g, '/');
  } catch (err2) {
    console.error('[ITAM Agent] Lỗi chuẩn bị database userData:', err2);
    activeDbPath = preferredDbPath;
    return process.env.DATABASE_URL || 'file:./prisma/dev.db';
  }
}

function startNextServer(appDir) {
  return new Promise((resolve) => {
    const nodeExecutable = findNodeExecutable(appDir);
    const nextBin = path.join(appDir, 'node_modules', 'next', 'dist', 'bin', 'next');
    const dbUrl = prepareDatabase(appDir);

    const env = Object.assign({}, process.env, {
      PORT: String(PORT),
      HOSTNAME: '0.0.0.0',
      NODE_ENV: 'production'
    });

    if (dbUrl) {
      env.DATABASE_URL = dbUrl;
    }

    const logPath = path.join(app.getPath('userData'), 'server.log');
    const logStream = fs.createWriteStream(logPath, { flags: 'a' });

    console.log(`[ITAM Agent] Khởi chạy Next.js bằng: ${nodeExecutable}`);
    console.log(`[ITAM Agent] Thư mục làm việc: ${appDir}`);
    console.log(`[ITAM Agent] Cơ sở dữ liệu: ${dbUrl}`);

    serverProcess = spawn(nodeExecutable, [nextBin, 'start', '-H', '0.0.0.0', '-p', String(PORT)], {
      cwd: appDir,
      env: env,
      stdio: 'pipe',
      windowsHide: true
    });

    serverProcess.stdout.on('data', (data) => {
      try { logStream.write(`[STDOUT] ${data}`); } catch (e) {}
    });

    serverProcess.stderr.on('data', (data) => {
      try { logStream.write(`[STDERR] ${data}`); } catch (e) {}
    });

    serverProcess.on('error', (err) => {
      console.error('[ITAM Agent Error]:', err);
      try { logStream.write(`[SERVER_ERROR] ${err}\n`); } catch (e) {}
    });

    // Polling kiểm tra server đã sẵn sàng phục vụ
    let attempts = 0;
    const maxAttempts = 35;
    const checkServer = () => {
      attempts++;
      const req = http.request({
        hostname: '127.0.0.1',
        port: PORT,
        path: '/login',
        method: 'GET',
        timeout: 1000
      }, () => {
        console.log('[ITAM Agent] Máy chủ đã sẵn sàng tiếp nhận kết nối!');
        resolve();
      });

      req.on('error', () => {
        if (attempts < maxAttempts) {
          setTimeout(checkServer, 1000);
        } else {
          resolve();
        }
      });
      req.end();
    };

    setTimeout(checkServer, 1000);
  });
}

function sendServerInfo() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    const ips = getNetworkIPs();
    mainWindow.webContents.send('server-info', {
      port: PORT,
      ips: ips,
      dbPath: activeDbPath,
      uptimeSeconds: Math.floor((Date.now() - startTime) / 1000)
    });
  }
}

function createTray() {
  const trayIconPath = path.join(__dirname, 'tray-icon.png');
  const iconToUse = fs.existsSync(trayIconPath) ? trayIconPath : path.join(__dirname, 'icon.ico');
  tray = new Tray(iconToUse);

  const ips = getNetworkIPs();
  const primaryIp = ips[0] ? ips[0].ip : '127.0.0.1';
  const serverUrl = `http://${primaryIp}:${PORT}`;

  const contextMenu = Menu.buildFromTemplate([
    { label: '⚡ ITAM Server Agent', enabled: false },
    { label: `🟢 Đang chạy 24/7 (Port ${PORT})`, enabled: false },
    { label: `🌐 IP: ${serverUrl}`, enabled: false },
    { type: 'separator' },
    {
      label: '🖥️ Mở Bảng Điều Khiển Agent',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: '🌐 Mở Web Quản trị (Trình duyệt)',
      click: () => {
        shell.openExternal(`http://localhost:${PORT}`);
      }
    },
    {
      label: '📋 Sao chép Địa chỉ Server',
      click: () => {
        clipboard.writeText(serverUrl);
      }
    },
    { type: 'separator' },
    {
      label: '❌ Thoát Agent & Tắt Máy Chủ',
      click: () => {
        isQuitting = true;
        cleanupServer();
        app.quit();
      }
    }
  ]);

  tray.setToolTip(`ITAM Server Agent - Đang chạy 24/7 (Port ${PORT})`);
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 680,
    height: 600,
    minWidth: 600,
    minHeight: 520,
    resizable: false,
    title: 'ITAM Server Agent - Đang chạy 24/7',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'agent-dashboard.html'));

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (tray) {
        tray.displayBalloon({
          title: 'ITAM Server Agent',
          content: 'Hệ thống ITAM Server vẫn đang chạy ngầm 24/7. Nhấp vào biểu tượng ở khay hệ thống để mở lại.',
          iconType: 'info'
        });
      }
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    sendServerInfo();
  });
}

// IPC Handlers
ipcMain.handle('get-server-info', () => {
  return {
    port: PORT,
    ips: getNetworkIPs(),
    dbPath: activeDbPath,
    uptimeSeconds: Math.floor((Date.now() - startTime) / 1000)
  };
});

ipcMain.on('open-browser', () => {
  shell.openExternal(`http://localhost:${PORT}`);
});

ipcMain.on('minimize-to-tray', () => {
  if (mainWindow) {
    mainWindow.hide();
    if (tray) {
      tray.displayBalloon({
        title: 'ITAM Server Agent',
        content: 'Hệ thống ITAM Server vẫn đang chạy ngầm 24/7. Nhấp vào biểu tượng ở khay hệ thống để mở lại.',
        iconType: 'info'
      });
    }
  }
});

function cleanupServer() {
  if (serverProcess) {
    try {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(serverProcess.pid), '/f', '/t']);
      } else {
        serverProcess.kill('SIGTERM');
      }
    } catch (e) {}
    serverProcess = null;
  }
}

app.whenReady().then(async () => {
  const appDir = app.isPackaged 
    ? path.join(process.resourcesPath, 'app')
    : path.resolve(__dirname, '..');

  createTray();
  createWindow();

  // Khởi động server Next.js ngầm
  await startNextServer(appDir);
  sendServerInfo();

  // Cập nhật uptime mỗi giây
  setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
      mainWindow.webContents.send('uptime-update', elapsedSeconds);
    }
  }, 1000);
});

app.on('window-all-closed', () => {
  // Không thoát khi đóng cửa sổ vì đây là Server Agent chạy 24/7
  // Chỉ thoát khi người dùng chọn "Thoát Agent & Tắt Máy Chủ" từ Tray menu
});

app.on('before-quit', () => {
  isQuitting = true;
  cleanupServer();
});
