const ApiError = require('../utils/ApiError');
const roommateRepository = require('../repositories/roommate.repository');

const listPosts = async (query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(30, Math.max(1, Number(query.limit) || 10));

  const { posts, total } = await roommateRepository.findAll({ page, limit });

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
  createPost,
  deletePost,
};
