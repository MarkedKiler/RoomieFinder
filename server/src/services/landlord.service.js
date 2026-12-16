const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/jwt');
const { sendLandlordDecisionEmail } = require('../utils/mailer');
const landlordRepository = require('../repositories/landlord.repository');

const registerLandlord = async (currentUser, payload) => {
  const existingProfile = await landlordRepository.findByUserId(currentUser.id);
  if (existingProfile) {
    throw new ApiError(409, 'Bạn đã đăng ký hồ sơ chủ trọ rồi');
  }

  const existingCccd = await landlordRepository.findByCccd(payload.cccd);
  if (existingCccd) {
    throw new ApiError(409, 'Số CCCD đã được sử dụng');
  }

  const shouldUpgradeRole = currentUser.role === 'user';
  const { landlord, updatedRole } = await landlordRepository.createWithRoleUpgrade(
    {
      user_id: currentUser.id,
      display_name: payload.display_name,
      cccd: payload.cccd,
      contact_phone: payload.contact_phone,
      contact_hours: payload.contact_hours,
      zalo_or_messenger: payload.zalo_or_messenger,
      address: payload.address,
    },
    shouldUpgradeRole
  );

  const finalRole = updatedRole || currentUser.role;
  const token = signToken({ id: currentUser.id, role: finalRole });

  return {
    landlord,
    role: finalRole,
    token,
  };
};

const getMyLandlordProfile = async (userId) => {
  const landlord = await landlordRepository.findByUserId(userId);
  if (!landlord) {
    throw new ApiError(404, 'Bạn chưa có hồ sơ chủ trọ');
  }
  return landlord;
};

const updateMyLandlordProfile = async (userId, payload) => {
  const existing = await landlordRepository.findByUserId(userId);
  if (!existing) {
    throw new ApiError(404, 'Bạn chưa có hồ sơ chủ trọ');
  }

  const updated = await landlordRepository.updateByUserId(userId, payload);
  return updated;
};

const verifyLandlordByAdmin = async (landlordId, isVerified) => {
  const updated = await landlordRepository.updateVerifyStatus(landlordId, isVerified);
  if (!updated) {
    throw new ApiError(404, 'Không tìm thấy hồ sơ chủ trọ');
  }

  if (isVerified && updated.user_email) {
    try {
      await sendLandlordDecisionEmail({
        to: updated.user_email,
        fullName: updated.user_full_name,
        displayName: updated.display_name,
        approved: true,
      });
    } catch (err) {
      console.warn('[MAILER] Không gửi được email duyệt chủ trọ:', err.message);
    }
  }

  return updated;
};

const rejectLandlordByAdmin = async (landlordId) => {
  const rejected = await landlordRepository.rejectApplicationById(landlordId);
  if (!rejected) {
    throw new ApiError(404, 'Không tìm thấy hồ sơ chủ trọ');
  }

  if (rejected.user_email) {
    try {
      await sendLandlordDecisionEmail({
        to: rejected.user_email,
        fullName: rejected.user_full_name,
        displayName: rejected.display_name,
        approved: false,
      });
    } catch (err) {
      console.warn('[MAILER] Không gửi được email từ chối chủ trọ:', err.message);
    }
  }

  return rejected;
};

module.exports = {
  registerLandlord,
  getMyLandlordProfile,
  updateMyLandlordProfile,
  verifyLandlordByAdmin,
  rejectLandlordByAdmin,
};
