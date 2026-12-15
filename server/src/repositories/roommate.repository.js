const db = require('../config/db');

const findAll = async ({page=1,limit=10,keyword='',postType=''}={})=>{
  const conditions=[],args=[];
  if(keyword){args.push(`%${keyword.replace(/[\\%_]/g,'\\$&')}%`);const i=args.length;conditions.push(`(rp.title ILIKE $${i} ESCAPE '\\' OR rp.location ILIKE $${i} ESCAPE '\\')`);}
  if(postType){args.push(postType);conditions.push(`rp.post_type=$${args.length}`);}
  const where=conditions.length?`WHERE ${conditions.join(' AND ')}`:'';
  const countRes=await db.query(`SELECT COUNT(*)::int AS total FROM roommate_posts rp ${where}`,args);
  args.push(limit,(page-1)*limit);
  const listRes=await db.query(`SELECT rp.id,rp.user_id,rp.post_type,rp.title,rp.location,
    rp.price::float8 AS price,rp.gender_preference,rp.description,rp.contact_phone,
    rp.zalo_link,rp.image_url,rp.created_at,rp.updated_at,u.full_name AS author_name,u.avatar_url AS author_avatar
    FROM roommate_posts rp JOIN users u ON u.id=rp.user_id ${where}
    ORDER BY rp.created_at DESC,rp.id DESC LIMIT $${args.length-1} OFFSET $${args.length}`,args);
  return {posts:listRes.rows,total:countRes.rows[0].total};
};

const findById = async (id) => {
  const res = await db.query(
    `SELECT
       rp.id,
       rp.user_id,
       rp.post_type,
       rp.title,
       rp.location,
       rp.price::float8 AS price,
       rp.gender_preference,
       rp.description,
       rp.contact_phone,
       rp.zalo_link,
       rp.image_url,
       rp.created_at,
       rp.updated_at,
       u.full_name AS author_name,
       u.avatar_url AS author_avatar
     FROM roommate_posts rp
     JOIN users u ON u.id = rp.user_id
     WHERE rp.id = $1`,
    [id]
  );
  return res.rows[0] || null;
};

const create = async ({
  user_id,
  post_type,
  title,
  location,
  price,
  gender_preference = 'any',
  description,
  contact_phone,
  zalo_link = null,
  image_url = null,
}) => {
  const res = await db.query(
    `INSERT INTO roommate_posts (
       user_id, post_type, title, location, price, gender_preference, description, contact_phone, zalo_link, image_url
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      user_id,
      post_type,
      title,
      location,
      price,
      gender_preference,
      description,
      contact_phone,
      zalo_link,
      image_url,
    ]
  );
  return findById(res.rows[0].id);
};

const findMine = async (userId) => {
  const res = await db.query(
    `SELECT rp.id, rp.user_id, rp.post_type, rp.title, rp.location,
            rp.price::float8 AS price, rp.gender_preference, rp.description,
            rp.contact_phone, rp.zalo_link, rp.image_url, rp.created_at, rp.updated_at,
            u.full_name AS author_name, u.avatar_url AS author_avatar
     FROM roommate_posts rp
     JOIN users u ON u.id = rp.user_id
     WHERE rp.user_id = $1
     ORDER BY rp.created_at DESC, rp.id DESC`,
    [userId]
  );
  return res.rows;
};

const removeById = async (id) => {
  const res = await db.query(
    `DELETE FROM roommate_posts
     WHERE id = $1
     RETURNING id`,
    [id]
  );
  return res.rows[0] || null;
};

module.exports = {
  findAll,
  findMine,
  findById,
  create,
  removeById,
};
