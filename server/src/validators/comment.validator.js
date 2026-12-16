const { body, param, query } = require('express-validator');

const listCommentsValidator = [
  query('targetType')
    .isIn(['room', 'roommate'])
    .withMessage('targetType chỉ nhận room hoặc roommate'),
  query('targetId')
    .isInt({ min: 1 })
    .withMessage('targetId không hợp lệ'),
];

const createCommentValidator = [
  body('target_type')
    .isIn(['room', 'roommate'])
    .withMessage('Loại bài đăng chỉ nhận room hoặc roommate'),
  body('target_id')
    .isInt({ min: 1 })
    .withMessage('ID bài đăng không hợp lệ'),
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Nội dung bình luận không được để trống')
    .isLength({ max: 1000 })
    .withMessage('Bình luận tối đa 1000 ký tự'),
];

const commentIdValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID bình luận không hợp lệ'),
];

module.exports = {
  listCommentsValidator,
  createCommentValidator,
  commentIdValidator,
};
