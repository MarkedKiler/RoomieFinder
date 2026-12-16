const ApiError = require('../utils/ApiError');
const commentRepository = require('../repositories/comment.repository');
const roomRepository = require('../repositories/room.repository');
const roommateRepository = require('../repositories/roommate.repository');

const ensureTargetExists = async (targetType, targetId) => {
  const target =
    targetType === 'room'
      ? await roomRepository.findById(targetId)
      : await roommateRepository.findById(targetId);

  if (!target) {
    throw new ApiError(404, 'Không tìm thấy bài đăng để bình luận');
  }
};

const listComments = async (targetType, targetId) => {
  return commentRepository.findByTarget(targetType, Number(targetId));
};

const createComment = async (userId, { target_type, target_id, content }) => {
  const targetId = Number(target_id);
  await ensureTargetExists(target_type, targetId);

  return commentRepository.create({
    target_type,
    target_id: targetId,
    user_id: userId,
    content: content.trim(),
  });
};

const deleteComment = async (currentUser, commentId) => {
  const comment = await commentRepository.findById(Number(commentId));
  if (!comment) {
    throw new ApiError(404, 'Không tìm thấy bình luận');
  }

  if (Number(comment.user_id) !== Number(currentUser.id) && currentUser.role !== 'admin') {
    throw new ApiError(403, 'Bạn không có quyền xóa bình luận này');
  }

  await commentRepository.removeById(comment.id);
};

module.exports = {
  listComments,
  createComment,
  deleteComment,
};
