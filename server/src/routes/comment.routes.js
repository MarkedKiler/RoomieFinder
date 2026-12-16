const express = require('express');
const commentController = require('../controllers/comment.controller');
const {
  listCommentsValidator,
  createCommentValidator,
  commentIdValidator,
} = require('../validators/comment.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', listCommentsValidator, validate, commentController.listComments);
router.post('/', verifyToken, createCommentValidator, validate, commentController.createComment);
router.delete('/:id', verifyToken, commentIdValidator, validate, commentController.deleteComment);

module.exports = router;
