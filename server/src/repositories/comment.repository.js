const db = require('../config/db');

const findByTarget = async (targetType, targetId) => {
  const result = await db.query(
    `SELECT c.id, c.target_type, c.target_id, c.user_id, c.content, c.created_at,
            u.full_name AS author_name, u.avatar_url AS author_avatar, u.role AS author_role
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.target_type = $1 AND c.target_id = $2
     ORDER BY c.created_at DESC, c.id DESC`,
    [targetType, targetId]
  );
  return result.rows;
};

const findById = async (id) => {
  const result = await db.query(
    `SELECT c.id, c.target_type, c.target_id, c.user_id, c.content, c.created_at,
            u.full_name AS author_name, u.avatar_url AS author_avatar, u.role AS author_role
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const create = async ({ target_type, target_id, user_id, content }) => {
  const result = await db.query(
    `INSERT INTO comments (target_type, target_id, user_id, content)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [target_type, target_id, user_id, content]
  );
  return findById(result.rows[0].id);
};

const removeById = async (id) => {
  const result = await db.query(
    `DELETE FROM comments
     WHERE id = $1
     RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
};

module.exports = {
  findByTarget,
  findById,
  create,
  removeById,
};
