const express = require('express');
const userController = require('../controllers/user.controller');
const {
  updateProfileValidator,
  changePasswordValidator,
} = require('../validators/user.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(verifyToken);

router.patch('/me', updateProfileValidator, validate, userController.updateMe);
router.patch('/me/password', changePasswordValidator, validate, userController.changePassword);

module.exports = router;
