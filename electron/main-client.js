const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');

app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

let mainWindow;
const configPath = path.join(app.getPath('userData'), 'server-ip.json');

function getSavedServer() {
  try {
    if (fs.existsSync(configPath)) {
      const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      return data.server || '';
    }
  } catch (e) {}
  return '';
}

function saveServer(ip) {
  try {
    fs.writeFileSync(configPath, JSON.stringify({ server: ip }), 'utf8');
  } catch (e) {}
}

function normalizeUrl(input) {
  let address = input.trim();
  if (!address.startsWith('http://') && !address.startsWith('https://')) {
    address = 'http://' + address;
  }
  const urlObj = new URL(address);
  if (!urlObj.port) {
    urlObj.port = '3001';
  }
  return urlObj.toString().replace(/\/$/, '');
}

function checkServerAlive(targetUrl, callback) {
  try {
    const urlObj = new URL(targetUrl);
    const req = http.request({
      hostname: urlObj.hostname,
      port: urlObj.port || 3001,
      path: '/login',
      method: 'GET',
      timeout: 4000
    }, (res) => {
      callback(true);
    });

    req.on('error', () => callback(false));
    req.on('timeout', () => {
      req.destroy();
      callback(false);
    });
    req.end();
  } catch (e) {
    callback(false);
  }
}

function setupMenu() {
  const template = [
    {
      label: 'Hệ thống',
      submenu: [
        {
          label: '🌐 Cấu hình IP Máy chủ',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => {
            if (mainWindow) {
              mainWindow.loadFile(path.join(__dirname, 'client-config.html'));
            }
          }
        },
        {
          label: '🔄 Tải lại trang',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            if (mainWindow) mainWindow.reload();
          }
        },
        { type: 'separator' },
        {
          label: '❌ Thoát',
          accelerator: 'CmdOrCtrl+Q',
          click: () => app.quit()
        }
      ]
    },
    {
      label: 'Xem',
      submenu: [
        { role: 'resetZoom', label: 'Tỉ lệ mặc định' },
        { role: 'zoomIn', label: 'Phóng to' },
        { role: 'zoomOut', label: 'Thu nhỏ' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Toàn màn hình' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    title: 'IT Asset Management (Client)',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  setupMenu();

  const savedServer = getSavedServer();
  if (savedServer) {
    const fullUrl = normalizeUrl(savedServer);
    checkServerAlive(fullUrl, (isAlive) => {
      if (isAlive) {
        mainWindow.loadURL(fullUrl);
      } else {
        mainWindow.loadFile(path.join(__dirname, 'client-config.html'));
      }
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, 'client-config.html'));
  }

  // Handle navigation errors (e.g. server went down)
  mainWindow.webContents.on('did-fail-load', () => {
    mainWindow.loadFile(path.join(__dirname, 'client-config.html'));
  });
}

ipcMain.handle('get-saved-ip', () => {
  return getSavedServer();
});

ipcMain.on('connect-server', (event, input) => {
  try {
    const fullUrl = normalizeUrl(input);
    checkServerAlive(fullUrl, (isAlive) => {
      if (isAlive) {
        saveServer(input);
        mainWindow.loadURL(fullUrl);
      } else {
        event.reply('connect-failed', `Không thể kết nối đến ${fullUrl}. Vui lòng kiểm tra lại địa chỉ IP hiển thị trên ITAM Server Agent hoặc đảm bảo máy chủ đang hoạt động.`);
      }
    });
  } catch (err) {
    event.reply('connect-failed', 'Địa chỉ IP không hợp lệ.');
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
