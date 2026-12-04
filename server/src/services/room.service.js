const ApiError = require('../utils/ApiError');
const roomRepository = require('../repositories/room.repository');
const landlordRepository = require('../repositories/landlord.repository');

const getFilters = async () => {
  return roomRepository.getFilterOptions();
};

const listRooms = async (query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(query.limit) || 12));

  const [{ rooms, total }, stats] = await Promise.all([
    roomRepository.findAll({ page, limit }),
    roomRepository.getStats(),
  ]);

  return {
    rooms,
    stats,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getRoomDetail = async (id) => {
  const room = await roomRepository.findById(Number(id));
  if (!room) {
    throw new ApiError(404, 'Không tìm thấy phòng trọ');
  }
  return room;
};

const createRoom = async (currentUser, payload) => {
  const landlord = await landlordRepository.findByUserId(currentUser.id);

  return roomRepository.create({
    owner_id: currentUser.id,
    landlord_id: landlord ? landlord.id : null,
    title: payload.title.trim(),
    description: payload.description ? payload.description.trim() : null,
    price: Number(payload.price),
    area: Number(payload.area),
    address: payload.address.trim(),
    district: payload.district ? payload.district.trim() : null,
    status: payload.status || 'available',
    amenity_ids: Array.isArray(payload.amenity_ids) ? payload.amenity_ids : [],
  });
};

module.exports = {
  getFilters,
  listRooms,
  getRoomDetail,
  createRoom,
};
