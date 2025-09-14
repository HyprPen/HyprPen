const bcrypt = require('bcrypt');
const { init } = require('../db');
const { getPool } = require('../db_pg');

const pool = getPool();

// If Postgres is configured (DATABASE_URL), use pg, otherwise use sqlite helpers
async function createUser(email, password) {
  const hash = await bcrypt.hash(password, 12);
  if (pool) {
    const res = await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email', [email, hash]);
    return res.rows[0];
  }
  const db = await init();
  const result = await db.run('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, hash]);
  return { id: result.lastID, email };
}

async function findUserByEmail(email) {
  if (pool) {
    const res = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    return res.rows[0];
  }
  const db = await init();
  return db.get('SELECT id, email, password_hash FROM users WHERE email = ?', [email]);
}

async function findUserById(id) {
  if (pool) {
    const res = await pool.query('SELECT id, email FROM users WHERE id = $1', [id]);
    return res.rows[0];
  }
  const db = await init();
  return db.get('SELECT id, email FROM users WHERE id = ?', [id]);
}

async function verifyPassword(user, password) {
  return bcrypt.compare(password, user.password_hash);
}

async function saveRefreshToken(userId, token, expiresAt) {
  if (pool) {
    return pool.query('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)', [userId, token, expiresAt]);
  }
  const db = await init();
  return db.run('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)', [userId, token, expiresAt]);
}

async function revokeRefreshToken(token) {
  if (pool) {
    return pool.query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
  }
  const db = await init();
  return db.run('DELETE FROM refresh_tokens WHERE token = ?', [token]);
}

async function findRefreshToken(token) {
  if (pool) {
    const res = await pool.query('SELECT id, user_id, token, expires_at FROM refresh_tokens WHERE token = $1', [token]);
    return res.rows[0];
  }
  const db = await init();
  return db.get('SELECT id, user_id, token, expires_at FROM refresh_tokens WHERE token = ?', [token]);
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  verifyPassword,
  saveRefreshToken,
  revokeRefreshToken,
  findRefreshToken,
};
