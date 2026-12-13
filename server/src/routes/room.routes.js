const express = require('express');
const roomController = require('../controllers/room.controller');
const { roomIdParamValidator, createRoomValidator, updateStatusValidator } = require('../validators/room.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/filters', roomController.getFilters);
router.get('/mine',verifyToken,roomController.myRooms);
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

router.put('/:id',verifyToken,roomIdParamValidator,createRoomValidator,validate,roomController.updateRoom);
router.patch('/:id/status',verifyToken,roomIdParamValidator,updateStatusValidator,validate,roomController.updateRoomStatus);
router.delete('/:id',verifyToken,roomIdParamValidator,validate,roomController.deleteRoom);
module.exports = router;
