const { DatabaseSync, backup } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const MAX_UPLOAD = 128 * 1024 * 1024;
const ID = /^(daily|manual|before-restore|before-upgrade)-[0-9TZ-]+-[a-f0-9]{8}\.db$/;
const CORE = ['User','Employee','HardwareAsset','SoftwareLicense','LicenseAssignment','AssetAssignment','MaintenanceLog'];

function databasePath() {
  const url = process.env.DATABASE_URL;
  if (!url?.startsWith('file:')) throw new Error('DATABASE_URL phải trỏ tới tệp SQLite.');
  const filename = decodeURIComponent(url.slice(5).split('?')[0]).replace(/^\/(?=[a-z]:)/i, '');
  if (!filename || filename === ':memory:') throw new Error('Cần chọn tệp SQLite trên ổ đĩa.');
  return path.resolve(path.resolve('prisma'), filename);
}

function backupDirectory() {
  return process.env.NEXA_BACKUP_DIR || path.join(path.dirname(databasePath()), 'backups');
}

function pendingPath() {
  return path.join(path.dirname(databasePath()), 'pending-restore.db');
}

function connect(filename, readOnly = true) {
  if (readOnly && !fs.existsSync(filename)) throw new Error('Không tìm thấy tệp cơ sở dữ liệu.');
  const db = new DatabaseSync(filename, { readOnly });
  db.exec('PRAGMA trusted_schema = OFF; PRAGMA busy_timeout = 10000;');
  return db;
}

function signature(db) {
  return JSON.stringify(db.prepare(
    "SELECT type, name, sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY name"
  ).all().filter(item => item.name !== '_prisma_migrations').map(item => ({
    ...item, sql: item.sql?.replace(/\s+/g, ' ').trim(),
  })));
}

function validate(filename, options = {}) {
  const db = connect(filename);
  try {
    if (db.prepare('PRAGMA integrity_check').all().some(row => row.integrity_check !== 'ok')) {
      throw new Error('Kiểm tra toàn vẹn SQLite thất bại.');
    }
    if (db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Bản sao có liên kết dữ liệu không hợp lệ.');
    const tables = new Set(db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all().map(row => row.name));
    if (!CORE.every(name => tables.has(name))) throw new Error('Tệp không phải cơ sở dữ liệu Nexa.');
    if (options.signature && signature(db) !== options.signature) {
      throw new Error('Cấu trúc bản sao khác phiên bản đang chạy. Hãy dùng trình khôi phục đúng phiên bản.');
    }
    if (options.requireAdmin && !db.prepare("SELECT 1 FROM User WHERE role = 'ADMIN'").get()) {
      throw new Error('Bản sao không có tài khoản quản trị.');
    }
    return signature(db);
  } finally { db.close(); }
}

function snapshotPath(id) {
  if (!ID.test(id)) throw new Error('Tên bản sao không hợp lệ.');
  return path.join(backupDirectory(), id);
}

function listSnapshots() {
  const directory = backupDirectory();
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && ID.test(entry.name))
    .map(entry => {
      const stat = fs.statSync(snapshotPath(entry.name));
      return { id: entry.name, bytes: stat.size, at: stat.mtime.toISOString() };
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}

async function snapshot(kind = 'manual') {
  if (!['daily','manual','before-restore','before-upgrade'].includes(kind)) throw new Error('Loại sao lưu không hợp lệ.');
  fs.mkdirSync(backupDirectory(), { recursive: true });
  const id = kind + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8) + '.db';
  const target = snapshotPath(id);
  const temporary = target + '.partial';
  const source = connect(databasePath());
  try {
    await backup(source, temporary);
    validate(temporary);
    fs.renameSync(temporary, target);
  } finally {
    source.close();
    fs.rmSync(temporary, { force: true });
  }
  return id;
}

async function dailySnapshot(now = Date.now()) {
  const recent = listSnapshots().find(item => item.id.startsWith('daily-'));
  if (recent && now - Date.parse(recent.at) < 24 * 60 * 60 * 1000) return null;
  const id = await snapshot('daily');
  for (const item of listSnapshots().filter(item => item.id.startsWith('daily-')).slice(14)) {
    fs.unlinkSync(snapshotPath(item.id));
  }
  return id;
}

function stageRestore(contents) {
  if (!contents.length || contents.length > MAX_UPLOAD) throw new Error('Bản sao phải nhỏ hơn hoặc bằng 128 MB.');
  const pending = pendingPath();
  const temp = pending + '.' + randomUUID() + '.partial';
  const current = connect(databasePath());
  try {
    fs.writeFileSync(temp, contents, { flag: 'wx' });
    validate(temp, { signature: signature(current), requireAdmin: true });
    fs.linkSync(temp, pending);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Đã có bản khôi phục chờ áp dụng.');
    throw error;
  } finally {
    current.close();
    fs.rmSync(temp, { force: true });
  }
}

async function restoreOffline(expectedSchema) {
  const live = databasePath();
  const pending = pendingPath();
  validate(pending, { signature: expectedSchema, requireAdmin: true });
  let previous = null;
  if (fs.existsSync(live)) {
    try { previous = await snapshot('before-restore'); }
    catch (error) { throw new Error('Không thể bảo toàn cơ sở dữ liệu cũ. Hãy dùng tùy chọn phục hồi mất máy chủ với thư mục dữ liệu mới.', { cause: error }); }
    const current = connect(live, false);
    try {
      if (current.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get()?.busy) throw new Error('Cơ sở dữ liệu vẫn đang được sử dụng.');
      current.exec('PRAGMA journal_mode = DELETE;');
    } finally { current.close(); }
  }
  if (['-wal','-shm','-journal'].some(suffix => fs.existsSync(live + suffix))) {
    throw new Error('Còn tệp nhật ký SQLite. Cần dừng mọi kết nối trước khi khôi phục.');
  }
  fs.renameSync(pending, live);
  return previous;
}

module.exports = {
  MAX_UPLOAD, databasePath, backupDirectory, pendingPath, listSnapshots, snapshot, snapshotPath,
  dailySnapshot, stageRestore, restoreOffline, validate, signature, connect,
};

