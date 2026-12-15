const ApiError = require('../utils/ApiError');
const roommateRepository = require('../repositories/roommate.repository');

const listPosts = async (query = {}) => {
  const ApiError = require('../utils/ApiError');
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  if(!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(limit)||limit<1||limit>30)
    throw new ApiError(400,'Phân trang không hợp lệ');
  const keyword=String(query.keyword||'').trim().slice(0,120);
  const postType=String(query.postType||'');
  if(postType && !['has_room','seeking_room'].includes(postType))throw new ApiError(400,'Loại tin không hợp lệ');
  const { posts, total } = await roommateRepository.findAll({ page, limit, keyword, postType });

  return {
    posts,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const createPost = async (userId, payload) => {
  const cleanPhone = payload.contact_phone.trim();
  const zaloLink = payload.zalo_link?.trim() || `https://zalo.me/${cleanPhone.replace(/^\+84/, '0')}`;

  return roommateRepository.create({
    user_id: userId,
    post_type: payload.post_type,
    title: payload.title.trim(),
    location: payload.location.trim(),
    price: Number(payload.price),
    gender_preference: payload.gender_preference || 'any',
    description: payload.description.trim(),
    contact_phone: cleanPhone,
    zalo_link: zaloLink,
    image_url: payload.image_url?.trim() || null,
  });
};

const myPosts = async (userId) => {
  return roommateRepository.findMine(userId);
};

const deletePost = async (currentUser, postId) => {
  const post = await roommateRepository.findById(Number(postId));
  if (!post) {
    throw new ApiError(404, 'Không tìm thấy tin tìm bạn ở ghép');
  }

  if (post.user_id !== currentUser.id && currentUser.role !== 'admin') {
    throw new ApiError(403, 'Bạn không có quyền xóa tin đăng này');
  }

  await roommateRepository.removeById(post.id);
};

module.exports = {
  listPosts,
  myPosts,
  createPost,
  deletePost,
};
