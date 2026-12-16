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

// Giai đoạn 2: Auth routes
router.use('/auth', require('./auth.routes'));

// Giai đoạn 3: User, Landlord & Admin routes
router.use('/users', require('./user.routes'));
router.use('/landlords', require('./landlord.routes'));
router.use('/admin', require('./admin.user.routes'));

// Giai đoạn 4: Rooms & Roommates routes
router.use('/rooms', require('./room.routes'));
router.use('/saved-rooms', require('./saved-room.routes'));
router.use('/ai', require('./ai.routes'));
router.use('/roommates', require('./roommate.routes'));
router.use('/comments', require('./comment.routes'));

module.exports = router;
