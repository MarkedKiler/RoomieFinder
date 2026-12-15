const express = require('express');
const roommateController = require('../controllers/roommate.controller');
const {
  createRoommateValidator,
  roommateIdValidator,
} = require('../validators/roommate.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', roommateController.listPosts);
router.get('/mine', verifyToken, roommateController.getMyPosts);
router.post('/', verifyToken, createRoommateValidator, validate, roommateController.createPost);
router.delete('/:id', verifyToken, roommateIdValidator, validate, roommateController.deletePost);

module.exports = router;
