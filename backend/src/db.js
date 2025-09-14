const path = require('path');
const sqlite3 = require('sqlite3');
const fs = require('fs');
const { promisify } = require('util');

const DB_PATH = process.env.NODE_ENV === 'test' ? ':memory:' : path.join(__dirname, '..', 'data', 'wifto.db');

let _db = null;

async function init() {
  if (_db) return _db;
  const driver = sqlite3.Database;
  // ensure containing directory exists (fixes SQLITE_CANTOPEN when folder missing)
  if (DB_PATH !== ':memory:') {
    const dir = path.dirname(DB_PATH);
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch (err) {
      // if mkdir fails, rethrow so caller sees the error
      throw err;
    }
  }
  const db = new driver(DB_PATH);

  // promisify needed methods
  db.runAsync = promisify(db.run.bind(db));
  db.getAsync = promisify(db.get.bind(db));
  db.allAsync = promisify(db.all.bind(db));
  db.execAsync = promisify(db.exec.bind(db));

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token TEXT NOT NULL,
      issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // preserve original methods to avoid recursion and provide promise wrappers
  const _origRun = db.run.bind(db);
  const _origGet = db.get.bind(db);
  const _origAll = db.all.bind(db);

  db.run = function (sql, params) {
    return new Promise((resolve, reject) => {
      _origRun(sql, params, function (err) {
        if (err) return reject(err);
        resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  };
  db.get = function (sql, params) {
    return new Promise((resolve, reject) => {
      _origGet(sql, params, (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });
  };
  db.all = function (sql, params) {
    return new Promise((resolve, reject) => {
      _origAll(sql, params, (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
  };

  _db = db;
  return _db;
}

module.exports = { init };
