const express = require('express');
const db = require('../config/db');

const router = express.Router();

router.get('/health', async (req, res, next) => {
  try {
    await db.query('SELECT 1');
    res.json({
      success: true,
      message: 'API đang hoạt động bình thường',
    });
  } catch (err) {
    next(err);
  }
});

// Giai đoạn 2: gắn auth.routes.js tại đây
// router.use('/auth', require('./auth.routes'));

module.exports = router;
