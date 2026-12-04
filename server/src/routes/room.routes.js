const express = require('express');
const roomController = require('../controllers/room.controller');
const { roomIdParamValidator, createRoomValidator } = require('../validators/room.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/filters', roomController.getFilters);
router.get('/', roomController.listRooms);
router.get('/:id', roomIdParamValidator, validate, roomController.getRoomDetail);
router.post(
  '/',
  verifyToken,
  requireRole('landlord', 'admin'),
  createRoomValidator,
  validate,
  roomController.createRoom
);

module.exports = router;
