const ApiError = require('../utils/ApiError');
const roomRepository = require('../repositories/room.repository');
const landlordRepository = require('../repositories/landlord.repository');

const getFilters = async () => {
  return roomRepository.getFilterOptions();
};

const listRooms = async (query = {}) => {
  // All query validation lives here; repository only receives safe normalized values.
  const positiveInt = (value, defaultValue, maximum) => {
    if (value === undefined || value === '') return defaultValue;
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1) throw new ApiError(400, 'Trang hoặc số lượng không hợp lệ');
    return Math.min(n, maximum);
  };
  const nonnegative = (value, field) => {
    if (value === undefined || value === '') return null;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) throw new ApiError(400, `${field} phải là số không âm`);
    return n;
  };
  const page = positiveInt(query.page, 1, 100000);
  const limit = positiveInt(query.limit, 12, 48);
  const keyword = String(query.keyword || '').trim().slice(0, 150);
  const district = String(query.district || '').trim().slice(0, 100);
  const minPrice = nonnegative(query.minPrice, 'Giá tối thiểu');
  const maxPrice = nonnegative(query.maxPrice, 'Giá tối đa');
  const minArea = nonnegative(query.minArea, 'Diện tích tối thiểu');
  const maxArea = nonnegative(query.maxArea, 'Diện tích tối đa');
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) throw new ApiError(400, 'Khoảng giá không hợp lệ');
  if (minArea !== null && maxArea !== null && minArea > maxArea) throw new ApiError(400, 'Khoảng diện tích không hợp lệ');
  const status = String(query.status || '').toLowerCase();
  if (status && !['available', 'rented'].includes(status)) throw new ApiError(400, 'Trạng thái không hợp lệ');
  const sort = String(query.sort || 'newest');
  if (!['newest', 'oldest', 'price_asc', 'price_desc', 'area_asc', 'area_desc'].includes(sort)) {
    throw new ApiError(400, 'Kiểu sắp xếp không hợp lệ');
  }
  const amenityIds = String(query.amenities || '')
    .split(',').filter(Boolean).map(Number);
  if (amenityIds.some((n) => !Number.isSafeInteger(n) || n < 1) || amenityIds.length > 50) {
    throw new ApiError(400, 'Danh sách tiện ích không hợp lệ');
  }
  const filters = {
    page, limit, keyword, district, minPrice, maxPrice, minArea, maxArea,
    status, sort, amenityIds: [...new Set(amenityIds)],
  };
  const [{ rooms, total }, stats] = await Promise.all([
    roomRepository.findAll(filters),
    roomRepository.getStats(),
  ]);
  return { rooms, stats, pagination: {
    page, limit, total, totalPages: Math.ceil(total / limit) || 1,
  } };
};

const getRoomDetail = async (id) => {
  const room = await roomRepository.findById(Number(id));
  if (!room) {
    throw new ApiError(404, 'Không tìm thấy phòng trọ');
  }
  return room;
};

const normalizeSlotsAndStatus = (rawSlots, rawStatus, fallbackSlots = 1) => {
  const requestedStatus = rawStatus === 'rented' ? 'rented' : 'available';
  if (rawSlots === undefined || rawSlots === null || rawSlots === '') {
    return {
      status: requestedStatus,
      available_slots: requestedStatus === 'rented' ? 0 : Math.max(1, Number(fallbackSlots) || 1),
    };
  }
  const slots = Math.max(0, Math.floor(Number(rawSlots)));
  if (slots === 0) {
    return { status: 'rented', available_slots: 0 };
  }
  return { status: 'available', available_slots: slots };
};

const createRoom = async (currentUser, payload) => {
  const landlord = await landlordRepository.findByUserId(currentUser.id);
  const { status, available_slots } = normalizeSlotsAndStatus(
    payload.available_slots,
    payload.status,
    1
  );

  return roomRepository.create({
    owner_id: currentUser.id,
    landlord_id: landlord ? landlord.id : null,
    title: payload.title.trim(),
    description: payload.description ? payload.description.trim() : null,
    price: Number(payload.price),
    area: Number(payload.area),
    address: payload.address.trim(),
    district: payload.district ? payload.district.trim() : null,
    status,
    available_slots,
    amenity_ids: Array.isArray(payload.amenity_ids) ? payload.amenity_ids : [],
  });
};


const assertRoomOwnership = async (user, id) => {
  const room = await roomRepository.findById(Number(id));
  if (!room) throw new ApiError(404,'Không tìm thấy tin phòng');
  if (Number(room.owner_id) !== Number(user.id) && user.role !== 'admin') {
    throw new ApiError(403,'Bạn chỉ có thể quản lý tin của mình');
  }
  return room;
};
const updateRoom = async (user,id,payload) => {
  const existing = await assertRoomOwnership(user,id);
  const { status, available_slots } = normalizeSlotsAndStatus(
    payload.available_slots,
    payload.status,
    existing.available_slots
  );
  const data = {
    title: payload.title.trim(), description: (payload.description || '').trim() || null,
    price: Number(payload.price), area: Number(payload.area),
    address: payload.address.trim(), district: payload.district.trim(),
    status,
    available_slots,
    amenity_ids: (payload.amenity_ids || []).map(Number),
  };
  return roomRepository.update(Number(id),data);
};
const changeStatus = async (user,id,status) => {
  await assertRoomOwnership(user,id);
  return roomRepository.updateStatus(Number(id),status);
};
const deleteRoom = async (user,id) => {
  await assertRoomOwnership(user,id);
  return roomRepository.remove(Number(id));
};
const myRooms = async (user) => roomRepository.findMine(user.id);

module.exports = {
  getFilters,
  listRooms,
  getRoomDetail,
  createRoom, updateRoom, changeStatus, deleteRoom, myRooms,
};
