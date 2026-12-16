const asyncHandler = require('../utils/asyncHandler');
const commentService = require('../services/comment.service');

const listComments = asyncHandler(async (req, res) => {
  const comments = await commentService.listComments(req.query.targetType, req.query.targetId);
  res.status(200).json({
    success: true,
    data: comments,
  });
});

const createComment = asyncHandler(async (req, res) => {
  const comment = await commentService.createComment(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Đã đăng bình luận',
    data: comment,
  });
});

const deleteComment = asyncHandler(async (req, res) => {
  await commentService.deleteComment(req.user, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Đã xóa bình luận',
  });
});

module.exports = {
  listComments,
  createComment,
  deleteComment,
};
