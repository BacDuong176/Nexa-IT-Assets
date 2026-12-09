const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');
const { spawn } = require('node:child_process');
const { isIPv4 } = require('node:net');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const store = require('./database.cjs');

const migrations = ['001-baseline.sql','002-pilot.sql']
  .map(name => fs.readFileSync(path.join(__dirname, 'migrations', name), 'utf8'));

function expectedSchema(count = migrations.length) {
  const db = new DatabaseSync(':memory:');
  try {
    for (const sql of migrations.slice(0, count)) db.exec(sql);
    return store.signature(db);
  } finally { db.close(); }
}

function migrate() {
  const filename = store.databasePath();
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = store.connect(filename, false);
  try {
    const current = store.signature(db);
    const version = current === '[]' ? 0
      : migrations.findIndex((_, index) => current === expectedSchema(index + 1)) + 1;
    if (!version && current !== '[]') throw new Error('Schema không khớp bản Nexa đã biết. Giữ nguyên tệp dữ liệu.');
    if (version === migrations.length) return;
    db.exec('BEGIN IMMEDIATE;');
    try {
      for (const sql of migrations.slice(version)) db.exec(sql);
      if (store.signature(db) !== expectedSchema()) throw new Error('Schema sau nâng cấp không hợp lệ.');
      db.exec('COMMIT;');
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  } finally { db.close(); }
}

async function initialize(username) {
  if (!username || !/^[a-z0-9][a-z0-9_.-]{2,49}$/i.test(username)) throw new Error('Tên quản trị từ 3 đến 50 ký tự A-Z, số, dấu chấm, gạch dưới hoặc gạch ngang.');
  const chunks = [];
  for await (const data of process.stdin) chunks.push(data);
  const password = Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
  if (password.length < 12 || Buffer.byteLength(password) > 72) throw new Error('Mật khẩu cần tối thiểu 12 ký tự và tối đa 72 byte.');
  const hash = await bcrypt.hash(password, 12);
  const db = store.connect(store.databasePath(), false);
  try {
    db.exec('BEGIN IMMEDIATE;');
    if (db.prepare('SELECT 1 FROM User').get()) {
      db.exec('ROLLBACK;');
      throw new Error('Đã có người dùng, không tạo lại tài khoản.');
    }
    db.prepare('INSERT INTO User (id, username, passwordHash, fullName, role) VALUES (?, ?, ?, ?, ?)').run(randomUUID(), username, hash, username, 'ADMIN');
    db.exec('COMMIT;');
  } finally { db.close(); }
}

function importDatabase(filename) {
  if (fs.existsSync(store.databasePath())) throw new Error('Chỉ nhập bản sao khi thư mục dữ liệu mới.');
  let schema = store.validate(filename, { requireAdmin: true });
  if (!migrations.some((_, index) => schema === expectedSchema(index + 1))) throw new Error('Phiên bản bản sao chưa được hỗ trợ.');
  fs.mkdirSync(path.dirname(store.databasePath()), { recursive: true });
  fs.copyFileSync(filename, store.databasePath(), fs.constants.COPYFILE_EXCL);
}

function serve() {
  const port = process.env.NEXA_PORT || '3001';
  const host = process.env.NEXA_BIND_IP || '127.0.0.1';
  if (host !== '127.0.0.1' && (!isIPv4(host) || !/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(host))) {
    throw new Error('Địa chỉ lắng nghe Nexa phải là IPv4 nội bộ.');
  }
  const child = spawn(process.execPath, [path.join('node_modules','next','dist','bin','next'), 'start', '-H', host, '-p', port], { stdio: 'inherit', windowsHide: true });
  let backingUp = false;
  const statusFile = path.join(path.dirname(store.databasePath()), 'backup-status.json');
  const run = async () => {
    if (backingUp) return;
    backingUp = true;
    try {
      await store.dailySnapshot();
      fs.rmSync(statusFile, { force: true });
    } catch (error) {
      console.error('Sao lưu định kỳ bị lỗi', error.message);
      try { fs.writeFileSync(statusFile, JSON.stringify({ failedAt: new Date().toISOString() })); }
      catch (failure) { console.error('Không ghi được trạng thái sao lưu', failure.message); }
    } finally { backingUp = false; }
  };
  const timer = setInterval(run, 15 * 60 * 1000);
  void run();
  for (const signal of ['SIGTERM','SIGINT']) process.once(signal, () => child.kill());
  child.on('error', error => { console.error(error.message); process.exit(1); });
  child.on('exit', code => { clearInterval(timer); process.exitCode = code ?? 1; });
}

(async () => {
  const settings = parseEnv(fs.readFileSync(process.env.NEXA_CONFIG || '.env', 'utf8'));
  for (const key of ['DATABASE_URL','NEXTAUTH_SECRET','NEXA_BACKUP_DIR','NEXA_PUBLIC_ORIGIN','NEXA_PORT','NEXA_BIND_IP']) {
    if (settings[key] === undefined) delete process.env[key];
    else process.env[key] = settings[key];
  }
  const [command, argument] = process.argv.slice(2);
  switch (command) {
    case 'migrate': migrate(); break;
    case 'init-admin': await initialize(argument); break;
    case 'import': importDatabase(argument); break;
    case 'backup': console.log(store.snapshotPath(await store.snapshot('manual'))); break;
    case 'backup-upgrade': console.log(store.snapshotPath(await store.snapshot('before-upgrade'))); break;
    case 'restore': await store.restoreOffline(expectedSchema()); break;
    case 'check': store.validate(store.databasePath(), { signature: expectedSchema(), requireAdmin: true }); break;
    case 'serve': serve(); break;
    default: throw new Error('Lệnh quản trị không hợp lệ.');
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });

