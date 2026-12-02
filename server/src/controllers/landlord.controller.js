const asyncHandler = require('../utils/asyncHandler');
const landlordService = require('../services/landlord.service');

const createLandlord = asyncHandler(async (req, res) => {
  const result = await landlordService.registerLandlord(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Đăng ký hồ sơ chủ trọ thành công',
    data: result,
  });
});

const getMyLandlord = asyncHandler(async (req, res) => {
  const landlord = await landlordService.getMyLandlordProfile(req.user.id);
  res.status(200).json({
    success: true,
    data: landlord,
  });
});

const updateMyLandlord = asyncHandler(async (req, res) => {
  const landlord = await landlordService.updateMyLandlordProfile(req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Cập nhật hồ sơ chủ trọ thành công',
    data: landlord,
  });
});

module.exports = {
  createLandlord,
  getMyLandlord,
  updateMyLandlord,
};
