const asyncHandler = require('../utils/asyncHandler');
const roomService = require('../services/room.service');

const getFilters = asyncHandler(async (req, res) => {
  const data = await roomService.getFilters();
  res.status(200).json({
    success: true,
    data,
  });
});

const listRooms = asyncHandler(async (req, res) => {
  const data = await roomService.listRooms(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const getRoomDetail = asyncHandler(async (req, res) => {
  const room = await roomService.getRoomDetail(req.params.id);
  res.status(200).json({
    success: true,
    data: room,
  });
});

const createRoom = asyncHandler(async (req, res) => {
  const room = await roomService.createRoom(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Đăng tin phòng trọ thành công!',
    data: room,
  });
});

module.exports = {
  getFilters,
  listRooms,
  getRoomDetail,
  createRoom,
};
