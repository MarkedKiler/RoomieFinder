const express = require('express');
const adminUserController = require('../controllers/admin.user.controller');
const {
  updateUserRoleValidator,
  userIdParamValidator,
} = require('../validators/user.validator');
const {
  landlordIdParamValidator,
  verifyLandlordValidator,
} = require('../validators/landlord.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(verifyToken, requireRole('admin'));

router.get('/users', adminUserController.getUsers);
router.patch('/users/:id/role', updateUserRoleValidator, validate, adminUserController.updateUserRole);
router.delete('/users/:id', userIdParamValidator, validate, adminUserController.deleteUser);
router.patch(
  '/landlords/:id/verify',
  verifyLandlordValidator,
  validate,
  adminUserController.verifyLandlord
);
router.delete(
  '/landlords/:id/reject',
  landlordIdParamValidator,
  validate,
  adminUserController.rejectLandlord
);

module.exports = router;
