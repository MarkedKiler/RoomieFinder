const db = require('../config/db');

const LANDLORD_FIELDS =
  'id, user_id, display_name, cccd, contact_phone, contact_hours, zalo_or_messenger, address, is_verified, created_at, updated_at';

const findByUserId = async (userId) => {
  const result = await db.query(
    `SELECT ${LANDLORD_FIELDS}
     FROM landlords
     WHERE user_id = $1`,
    [userId]
  );
  return result.rows[0] || null;
};

const findById = async (id) => {
  const result = await db.query(
    `SELECT ${LANDLORD_FIELDS}
     FROM landlords
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const findByCccd = async (cccd) => {
  const result = await db.query(
    `SELECT id, user_id, cccd
     FROM landlords
     WHERE cccd = $1`,
    [cccd]
  );
  return result.rows[0] || null;
};

const createWithRoleUpgrade = async (
  { user_id, display_name, cccd, contact_phone, contact_hours, zalo_or_messenger, address },
  shouldUpgradeRole
) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const landlordResult = await client.query(
      `INSERT INTO landlords (user_id, display_name, cccd, contact_phone, contact_hours, zalo_or_messenger, address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${LANDLORD_FIELDS}`,
      [
        user_id,
        display_name,
        cccd,
        contact_phone,
        contact_hours || null,
        zalo_or_messenger || null,
        address || null,
      ]
    );

    let updatedRole = null;
    if (shouldUpgradeRole) {
      const userResult = await client.query(
        `UPDATE users
         SET role = 'landlord',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING role`,
        [user_id]
      );
      updatedRole = userResult.rows[0]?.role || null;
    }

    await client.query('COMMIT');
    return {
      landlord: landlordResult.rows[0],
      updatedRole,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const updateByUserId = async (
  userId,
  { display_name, contact_phone, contact_hours, zalo_or_messenger, address }
) => {
  const result = await db.query(
    `UPDATE landlords
     SET display_name = COALESCE($1, display_name),
         contact_phone = COALESCE($2, contact_phone),
         contact_hours = CASE WHEN $3::boolean THEN $4 ELSE contact_hours END,
         zalo_or_messenger = CASE WHEN $5::boolean THEN $6 ELSE zalo_or_messenger END,
         address = CASE WHEN $7::boolean THEN $8 ELSE address END,
         updated_at = CURRENT_TIMESTAMP
     WHERE user_id = $9
     RETURNING ${LANDLORD_FIELDS}`,
    [
      display_name ?? null,
      contact_phone ?? null,
      contact_hours !== undefined,
      contact_hours === '' ? null : contact_hours ?? null,
      zalo_or_messenger !== undefined,
      zalo_or_messenger === '' ? null : zalo_or_messenger ?? null,
      address !== undefined,
      address === '' ? null : address ?? null,
      userId,
    ]
  );
  return result.rows[0] || null;
};

const updateVerifyStatus = async (id, isVerified) => {
  const result = await db.query(
    `UPDATE landlords
     SET is_verified = $1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $2
     RETURNING ${LANDLORD_FIELDS}`,
    [isVerified, id]
  );
  const landlord = result.rows[0];
  if (!landlord) return null;

  const userRes = await db.query(
    `SELECT email, full_name FROM users WHERE id = $1`,
    [landlord.user_id]
  );
  return {
    ...landlord,
    user_email: userRes.rows[0]?.email || null,
    user_full_name: userRes.rows[0]?.full_name || null,
  };
};

const rejectApplicationById = async (id) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const infoRes = await client.query(
      `SELECT l.id, l.user_id, l.display_name, u.email AS user_email, u.full_name AS user_full_name
       FROM landlords l
       JOIN users u ON u.id = l.user_id
       WHERE l.id = $1`,
      [id]
    );
    const info = infoRes.rows[0] || null;
    if (!info) {
      await client.query('ROLLBACK');
      return null;
    }

    await client.query(
      `UPDATE rooms
       SET landlord_id = NULL
       WHERE landlord_id = $1`,
      [id]
    );

    await client.query(`DELETE FROM landlords WHERE id = $1`, [id]);

    await client.query(
      `UPDATE users
       SET role = 'user',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND role = 'landlord'`,
      [info.user_id]
    );

    await client.query('COMMIT');
    return info;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  findByUserId,
  findById,
  findByCccd,
  createWithRoleUpgrade,
  updateByUserId,
  updateVerifyStatus,
  rejectApplicationById,
};
