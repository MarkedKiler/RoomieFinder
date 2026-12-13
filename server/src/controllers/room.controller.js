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


const myRooms = asyncHandler(async (req,res) => {
  res.json({success:true,data:await roomService.myRooms(req.user)});
});
const updateRoom = asyncHandler(async (req,res) => {
  res.json({success:true,message:'Cập nhật tin thành công',data:await roomService.updateRoom(req.user,req.params.id,req.body)});
});
const updateRoomStatus = asyncHandler(async (req,res) => {
  res.json({success:true,message:'Đổi trạng thái thành công',data:await roomService.changeStatus(req.user,req.params.id,req.body.status)});
});
const deleteRoom = asyncHandler(async (req,res) => {
  await roomService.deleteRoom(req.user,req.params.id);
  res.json({success:true,message:'Đã xóa tin phòng'});
});

module.exports = {
  getFilters,
  listRooms,
  getRoomDetail,
  createRoom, myRooms, updateRoom, updateRoomStatus, deleteRoom,
};
