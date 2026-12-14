const db = require('../config/db');
const findForUser = async (userId) => {
  const result = await db.query(`
    SELECT r.id, r.owner_id, r.title, r.description, r.price::float8 AS price,
           r.area::float AS area, r.address, r.district, r.status, r.created_at,
           sr.saved_at,
           COALESCE((SELECT json_agg(json_build_object('id', a.id, 'name', a.name) ORDER BY a.id)
                     FROM room_amenities ra JOIN amenities a ON a.id=ra.amenity_id
                     WHERE ra.room_id=r.id),'[]'::json) AS amenities
    FROM saved_rooms sr JOIN rooms r ON r.id=sr.room_id
    WHERE sr.user_id=$1 ORDER BY sr.saved_at DESC, sr.id DESC`,[userId]);
  return result.rows;
};
const save = async (userId, roomId) => {
  const result = await db.query(`
    INSERT INTO saved_rooms(user_id, room_id)
    SELECT $1, id FROM rooms WHERE id=$2
    ON CONFLICT (user_id,room_id) DO NOTHING
    RETURNING id`,[userId,roomId]);
  if (result.rowCount) return {created:true};
  const exists = await db.query('SELECT id FROM rooms WHERE id=$1',[roomId]);
  return exists.rowCount ? {created:false} : null;
};
const remove = async (userId, roomId) => db.query('DELETE FROM saved_rooms WHERE user_id=$1 AND room_id=$2',[userId,roomId]);
module.exports={findForUser,save,remove};
