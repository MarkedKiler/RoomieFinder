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

// User values are always parameters. Sort expressions are fixed, never raw input.
const SORT_SQL = Object.freeze({
  newest: 'r.created_at DESC, r.id DESC',
  oldest: 'r.created_at ASC, r.id ASC',
  price_asc: 'r.price ASC, r.id DESC',
  price_desc: 'r.price DESC, r.id DESC',
  area_asc: 'r.area ASC, r.id DESC',
  area_desc: 'r.area DESC, r.id DESC',
});

const findAll = async ({
  page = 1, limit = 12, keyword = '', district = '',
  minPrice = null, maxPrice = null, minArea = null, maxArea = null,
  status = '', sort = 'newest', amenityIds = [],
} = {}) => {
  const clauses = [];
  const params = [];
  const add = (value) => { params.push(value); return `$${params.length}`; };

  if (keyword) {
    // ILIKE includes literal keyword; escape SQL wildcard characters in user text.
    const escaped = keyword.replace(/[\\%_]/g, '\\$&');
    const p = add(`%${escaped}%`);
    clauses.push(`(r.title ILIKE ${p} ESCAPE '\\' OR r.address ILIKE ${p} ESCAPE '\\' OR COALESCE(r.district, '') ILIKE ${p} ESCAPE '\\')`);
  }
  if (district) clauses.push(`r.district = ${add(district)}`);
  if (minPrice !== null) clauses.push(`r.price >= ${add(minPrice)}`);
  if (maxPrice !== null) clauses.push(`r.price <= ${add(maxPrice)}`);
  if (minArea !== null) clauses.push(`r.area >= ${add(minArea)}`);
  if (maxArea !== null) clauses.push(`r.area <= ${add(maxArea)}`);
  if (status) clauses.push(`r.status = ${add(status)}`);
  if (amenityIds.length) {
    const p = add(amenityIds);
    // Requires ALL selected amenities; no duplication of rooms in result.
    clauses.push(`(SELECT COUNT(DISTINCT ra.amenity_id)::int FROM room_amenities ra
       WHERE ra.room_id = r.id AND ra.amenity_id = ANY(${p}::int[])) = ${amenityIds.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const countResult = await db.query(`SELECT COUNT(*)::int AS total FROM rooms r ${where}`, params);
  const limitParam = add(limit);
  const offsetParam = add((page - 1) * limit);
  const roomsResult = await db.query(
    `SELECT r.id, r.owner_id, r.landlord_id, r.title, r.description,
       r.price::float8 AS price, r.area::float AS area, r.address, r.district,
       r.status, r.available_slots, r.created_at, r.updated_at,
       l.display_name AS landlord_name, l.contact_phone AS landlord_phone,
       COALESCE(l.is_verified, FALSE) AS landlord_verified,
       COALESCE((SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'icon', a.icon) ORDER BY a.id)
         FROM room_amenities ra JOIN amenities a ON a.id = ra.amenity_id
         WHERE ra.room_id = r.id), '[]'::json) AS amenities
     FROM rooms r LEFT JOIN landlords l ON l.id = r.landlord_id
     ${where}
     ORDER BY ${SORT_SQL[sort] || SORT_SQL.newest}
     LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params
  );
  return { rooms: roomsResult.rows, total: countResult.rows[0].total };
};

const findById = async (id) => {
  const result = await db.query(
    `SELECT
       r.id,
       r.owner_id,
       r.landlord_id,
       r.title,
       r.description,
       r.price::float8 AS price,
       r.area::float AS area,
       r.address,
       r.district,
       r.status,
       r.available_slots,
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
  available_slots = 1,
  amenity_ids = [],
}) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const roomResult = await client.query(
      `INSERT INTO rooms (owner_id, landlord_id, title, description, price, area, address, district, status, available_slots)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [owner_id, landlord_id, title, description, price, area, address, district, status, available_slots]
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


// Changes to a room and its amenities must commit or roll back together.
const update = async (id, payload) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(`UPDATE rooms SET
      title=$2, description=$3, price=$4, area=$5, address=$6, district=$7,
      status=$8, available_slots=$9, updated_at=CURRENT_TIMESTAMP WHERE id=$1 RETURNING id`,
      [id, payload.title, payload.description, payload.price, payload.area, payload.address, payload.district, payload.status, payload.available_slots ?? 1]);
    if (!result.rowCount) { await client.query('ROLLBACK'); return null; }
    await client.query('DELETE FROM room_amenities WHERE room_id=$1',[id]);
    for (const amenityId of [...new Set(payload.amenity_ids || [])]) {
      await client.query(`INSERT INTO room_amenities (room_id, amenity_id)
        VALUES ($1,$2) ON CONFLICT DO NOTHING`,[id,amenityId]);
    }
    await client.query('COMMIT');
    return findById(id);
  } catch (e) { await client.query('ROLLBACK'); throw e; }
  finally { client.release(); }
};
const updateStatus = async (id, status) => {
  const result = await db.query(
    `UPDATE rooms
     SET status = $2::varchar,
         available_slots = CASE
           WHEN $2::text = 'rented' THEN 0
           ELSE GREATEST(COALESCE(available_slots, 1), 1)
         END,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
     RETURNING id`,
    [id, status]
  );
  return result.rowCount ? findById(id) : null;
};
const remove = async (id) => {
  const result = await db.query('DELETE FROM rooms WHERE id=$1 RETURNING id',[id]);
  return Boolean(result.rowCount);
};
const findMine = async (ownerId) => {
  const result = await db.query(`SELECT r.id,r.owner_id,r.title,r.description,r.price::float8 AS price,
    r.area::float AS area,r.address,r.district,r.status,r.available_slots,r.created_at,
    COALESCE((SELECT json_agg(json_build_object('id',a.id,'name',a.name) ORDER BY a.id)
      FROM room_amenities ra JOIN amenities a ON a.id=ra.amenity_id WHERE ra.room_id=r.id),'[]'::json) AS amenities
    FROM rooms r WHERE r.owner_id=$1 ORDER BY r.created_at DESC,r.id DESC`,[ownerId]);
  return result.rows;
};

module.exports = {
  getFilterOptions,
  getStats,
  findAll,
  findById,
  create,
  update, updateStatus, remove, findMine,
};
