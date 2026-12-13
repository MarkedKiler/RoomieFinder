const express = require('express');
const { param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const saved = require('../repositories/saved-room.repository');
const router = express.Router();
router.use(verifyToken);
router.get('/', asyncHandler(async (req, res) => {
  const rooms = await saved.findForUser(req.user.id);
  res.json({ success: true, data: rooms });
}));
const checkId = [param('roomId').isInt({min:1}).withMessage('ID phòng không hợp lệ'), validate];
router.post('/:roomId', checkId, asyncHandler(async (req, res) => {
  const result = await saved.save(req.user.id, Number(req.params.roomId));
  if (!result) throw new ApiError(404, 'Không tìm thấy phòng');
  res.status(result.created ? 201 : 200).json({success: true, message: result.created ? 'Đã lưu phòng' : 'Phòng đã được lưu', data: {saved: true}});
}));
router.delete('/:roomId', checkId, asyncHandler(async (req, res) => {
  await saved.remove(req.user.id, Number(req.params.roomId));
  res.json({success: true, message:'Đã bỏ lưu phòng', data:{saved:false}});
}));
module.exports = router;
