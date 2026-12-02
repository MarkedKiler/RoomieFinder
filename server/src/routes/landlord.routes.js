const express = require('express');
const landlordController = require('../controllers/landlord.controller');
const {
  createLandlordValidator,
  updateLandlordValidator,
} = require('../validators/landlord.validator');
const validate = require('../middlewares/validate.middleware');
const { verifyToken } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

const router = express.Router();

router.use(verifyToken);

router.post('/', createLandlordValidator, validate, landlordController.createLandlord);
router.get('/me', requireRole('landlord', 'admin'), landlordController.getMyLandlord);
router.put(
  '/me',
  requireRole('landlord', 'admin'),
  updateLandlordValidator,
  validate,
  landlordController.updateMyLandlord
);

module.exports = router;
