const db = require('../config/db');

const getFilterOptions = async () => {
  const [districtsRes, amenitiesRes] = await Promise.all([
    db.query(
      `SELECT DISTINCT district
       FROM rooms
       WHERE district IS NOT NULL AND TRIM(district) <> ''
       ORDER BY district ASC`
    ),
    db.query(
      `SELECT id, name, icon
       FROM amenities
       ORDER BY id ASC`
    ),
  ]);

  return {
    districts: districtsRes.rows.map((r) => r.district),
    amenities: amenitiesRes.rows,
  };
};

const getStats = async () => {
  const result = await db.query(
    `SELECT
       COUNT(*)::int AS total_rooms,
       COUNT(*) FILTER (WHERE status = 'available')::int AS available_rooms
     FROM rooms`
  );
  return result.rows[0];
};

const findAll = async ({ page = 1, limit = 12 } = {}) => {
  const offset = (page - 1) * limit;

  const countResult = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM rooms`
  );

  const roomsResult = await db.query(
    `SELECT
       r.id,
       r.owner_id,
       r.landlord_id,
       r.title,
       r.description,
       r.price::bigint AS price,
       r.area::float AS area,
       r.address,
       r.district,
       r.status,
       r.created_at,
       r.updated_at,
       l.display_name AS landlord_name,
       l.contact_phone AS landlord_phone,
       COALESCE(l.is_verified, FALSE) AS landlord_verified,
       COALESCE(
         (
           SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'icon', a.icon) ORDER BY a.id)
           FROM room_amenities ra
           JOIN amenities a ON a.id = ra.amenity_id
           WHERE ra.room_id = r.id
         ),
         '[]'::json
       ) AS amenities
     FROM rooms r
     LEFT JOIN landlords l ON l.id = r.landlord_id
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return {
    rooms: roomsResult.rows,
    total: countResult.rows[0].total,
  };
};

const findById = async (id) => {
  const result = await db.query(
    `SELECT
       r.id,
       r.owner_id,
       r.landlord_id,
       r.title,
       r.description,
       r.price::bigint AS price,
       r.area::float AS area,
       r.address,
       r.district,
       r.status,
       r.created_at,
       r.updated_at,
       u.full_name AS owner_name,
       u.phone AS owner_phone,
       u.avatar_url AS owner_avatar,
       l.display_name AS landlord_name,
       l.contact_phone AS landlord_phone,
       l.contact_hours AS landlord_contact_hours,
       l.zalo_or_messenger AS landlord_zalo,
       l.address AS landlord_address,
       COALESCE(l.is_verified, FALSE) AS landlord_verified,
       COALESCE(
         (
           SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'icon', a.icon) ORDER BY a.id)
           FROM room_amenities ra
           JOIN amenities a ON a.id = ra.amenity_id
           WHERE ra.room_id = r.id
         ),
         '[]'::json
       ) AS amenities
     FROM rooms r
     LEFT JOIN users u ON u.id = r.owner_id
     LEFT JOIN landlords l ON l.id = r.landlord_id
     WHERE r.id = $1`,
    [id]
  );

  return result.rows[0] || null;
};

const create = async ({
  owner_id,
  landlord_id = null,
  title,
  description = null,
  price,
  area,
  address,
  district = null,
  status = 'available',
  amenity_ids = [],
}) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const roomResult = await client.query(
      `INSERT INTO rooms (owner_id, landlord_id, title, description, price, area, address, district, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [owner_id, landlord_id, title, description, price, area, address, district, status]
    );

    const roomId = roomResult.rows[0].id;

    if (Array.isArray(amenity_ids) && amenity_ids.length > 0) {
      const uniqueIds = [...new Set(amenity_ids.map((id) => Number(id)).filter((n) => Number.isInteger(n) && n > 0))];
      for (const amenityId of uniqueIds) {
        await client.query(
          `INSERT INTO room_amenities (room_id, amenity_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [roomId, amenityId]
        );
      }
    }

    await client.query('COMMIT');
    return findById(roomId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  getFilterOptions,
  getStats,
  findAll,
  findById,
  create,
};
