const db = require('../config/db');

const PUBLIC_USER_FIELDS =
  'id, full_name, email, phone, role, avatar_url, created_at, updated_at';

const findByEmail = async (email) => {
  const result = await db.query(
    `SELECT id, full_name, email, password_hash, phone, role, avatar_url, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );
  return result.rows[0] || null;
};

const findById = async (id) => {
  const result = await db.query(
    `SELECT ${PUBLIC_USER_FIELDS}
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const create = async ({ full_name, email, password_hash, phone = null, role = 'user' }) => {
  const result = await db.query(
    `INSERT INTO users (full_name, email, password_hash, phone, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${PUBLIC_USER_FIELDS}`,
    [full_name, email, password_hash, phone || null, role]
  );
  return result.rows[0];
};

module.exports = {
  findByEmail,
  findById,
  create,
};
