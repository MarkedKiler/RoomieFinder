const express = require('express');
const authController = require('../controllers/auth.controller');
const {
  registerValidator,
  loginValidator,
  verifyEmailValidator,
  resendVerificationValidator,
} = require('../validators/auth.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/register', registerValidator, validate, authController.register);
router.post('/verify-email', verifyEmailValidator, validate, authController.verifyEmail);
router.post('/resend-verification', resendVerificationValidator, validate, authController.resendVerification);
router.post('/login', loginValidator, validate, authController.login);
router.get('/me', verifyToken, authController.getMe);

module.exports = router;
