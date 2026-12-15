const db = require('../config/db');

const PUBLIC_USER_FIELDS =
  'id, full_name, email, phone, role, avatar_url, is_verified, created_at, updated_at';

const findByEmail = async (email) => {
  const result = await db.query(
    `SELECT id, full_name, email, password_hash, phone, role, avatar_url,
            is_verified, verification_code, verification_expires_at, created_at, updated_at
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  return result.rows[0] || null;
};

const findByEmailOrPhone = async (identifier) => {
  const cleaned = String(identifier || '').trim();
  if (!cleaned) return null;

  if (cleaned.includes('@')) {
    return findByEmail(cleaned);
  }

  const normalized = cleaned.replace(/[\s.-]/g, '');
  const altPhone = normalized.startsWith('+84')
    ? `0${normalized.slice(3)}`
    : normalized.startsWith('0')
      ? `+84${normalized.slice(1)}`
      : normalized;

  const result = await db.query(
    `SELECT id, full_name, email, password_hash, phone, role, avatar_url,
            is_verified, verification_code, verification_expires_at, created_at, updated_at
     FROM users
     WHERE phone = $1 OR phone = $2
     ORDER BY id ASC
     LIMIT 1`,
    [normalized, altPhone]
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

const findByIdWithPassword = async (id) => {
  const result = await db.query(
    `SELECT id, full_name, email, password_hash, phone, role, avatar_url, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const create = async ({
  full_name,
  email,
  password_hash,
  phone = null,
  role = 'user',
  is_verified = false,
  verification_code = null,
  verification_expires_at = null,
}) => {
  const result = await db.query(
    `INSERT INTO users (
       full_name, email, password_hash, phone, role,
       is_verified, verification_code, verification_expires_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${PUBLIC_USER_FIELDS}`,
    [
      full_name,
      email,
      password_hash,
      phone || null,
      role,
      is_verified,
      verification_code,
      verification_expires_at,
    ]
  );
  return result.rows[0];
};

const updateUnverifiedRegistration = async (
  id,
  { full_name, password_hash, phone = null, verification_code, verification_expires_at }
) => {
  const result = await db.query(
    `UPDATE users
     SET full_name = $1,
         password_hash = $2,
         phone = $3,
         verification_code = $4,
         verification_expires_at = $5,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $6 AND is_verified = FALSE
     RETURNING ${PUBLIC_USER_FIELDS}`,
    [full_name, password_hash, phone || null, verification_code, verification_expires_at, id]
  );
  return result.rows[0] || null;
};

const updateVerificationOtp = async (id, { verification_code, verification_expires_at }) => {
  const result = await db.query(
    `UPDATE users
     SET verification_code = $1,
         verification_expires_at = $2,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $3
     RETURNING ${PUBLIC_USER_FIELDS}`,
    [verification_code, verification_expires_at, id]
  );
  return result.rows[0] || null;
};

const markEmailVerified = async (id) => {
  const result = await db.query(
    `UPDATE users
     SET is_verified = TRUE,
         verification_code = NULL,
         verification_expires_at = NULL,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING ${PUBLIC_USER_FIELDS}`,
    [id]
  );
  return result.rows[0] || null;
};

const updateProfile = async (id, { full_name, phone, avatar_url }) => {
  const result = await db.query(
    `UPDATE users
     SET full_name = COALESCE($1, full_name),
         phone = CASE WHEN $2::boolean THEN $3 ELSE phone END,
         avatar_url = CASE WHEN $4::boolean THEN $5 ELSE avatar_url END,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $6
     RETURNING ${PUBLIC_USER_FIELDS}`,
    [
      full_name ?? null,
      phone !== undefined,
      phone === '' ? null : phone ?? null,
      avatar_url !== undefined,
      avatar_url === '' ? null : avatar_url ?? null,
      id,
    ]
  );
  return result.rows[0] || null;
};

const updatePassword = async (id, password_hash) => {
  const result = await db.query(
    `UPDATE users
     SET password_hash = $1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $2
     RETURNING id`,
    [password_hash, id]
  );
  return result.rows[0] || null;
};

const findAllAdmin = async ({ search = '', role = '', page = 1, limit = 20 }) => {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }

  if (role) {
    params.push(role);
    conditions.push(`u.role = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM users u
     ${whereClause}`,
    params
  );

  const listParams = [...params, limit, offset];
  const usersResult = await db.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.avatar_url, u.created_at, u.updated_at,
            l.id AS landlord_id, l.display_name AS landlord_display_name, l.cccd AS landlord_cccd, l.is_verified AS landlord_verified
     FROM users u
     LEFT JOIN landlords l ON l.user_id = u.id
     ${whereClause}
     ORDER BY u.id DESC
     LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
    listParams
  );

  return {
    users: usersResult.rows,
    total: countResult.rows[0].total,
  };
};

const updateRole = async (id, role) => {
  const result = await db.query(
    `UPDATE users
     SET role = $1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $2
     RETURNING ${PUBLIC_USER_FIELDS}`,
    [role, id]
  );
  return result.rows[0] || null;
};

const removeById = async (id) => {
  const result = await db.query(
    `DELETE FROM users
     WHERE id = $1
     RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
};

module.exports = {
  findByEmail,
  findByEmailOrPhone,
  findById,
  findByIdWithPassword,
  create,
  updateUnverifiedRegistration,
  updateVerificationOtp,
  markEmailVerified,
  updateProfile,
  updatePassword,
  findAllAdmin,
  updateRole,
  removeById,
};
