const asyncHandler = require('../utils/asyncHandler');
const roommateService = require('../services/roommate.service');

const listPosts = asyncHandler(async (req, res) => {
  const data = await roommateService.listPosts(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

const createPost = asyncHandler(async (req, res) => {
  const post = await roommateService.createPost(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Đăng tin tìm bạn ở ghép thành công!',
    data: post,
  });
});

const getMyPosts = asyncHandler(async (req, res) => {
  const posts = await roommateService.myPosts(req.user.id);
  res.status(200).json({
    success: true,
    data: posts,
  });
});

const deletePost = asyncHandler(async (req, res) => {
  await roommateService.deletePost(req.user, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Đã xóa tin tìm bạn ở ghép',
  });
});

module.exports = {
  listPosts,
  getMyPosts,
  createPost,
  deletePost,
};
