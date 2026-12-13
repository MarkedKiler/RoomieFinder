const { body, param } = require('express-validator');

const roomIdParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID phòng trọ không hợp lệ'),
];

const createRoomValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Tiêu đề tin đăng không được để trống')
    .isLength({ min: 5, max: 200 })
    .withMessage('Tiêu đề phải từ 5 đến 200 ký tự'),

  body('price')
    .notEmpty()
    .withMessage('Giá thuê không được để trống')
    .isFloat({ gt: 0 })
    .withMessage('Giá thuê phải lớn hơn 0'),

  body('area')
    .notEmpty()
    .withMessage('Diện tích không được để trống')
    .isFloat({ gt: 0, max: 1000 })
    .withMessage('Diện tích phải lớn hơn 0 m²'),

  body('address')
    .trim()
    .notEmpty()
    .withMessage('Địa chỉ chi tiết không được để trống')
    .isLength({ min: 5, max: 255 })
    .withMessage('Địa chỉ phải từ 5 đến 255 ký tự'),

  body('district')
    .trim()
    .notEmpty()
    .withMessage('Khu vực / Quận huyện không được để trống')
    .isLength({ max: 100 })
    .withMessage('Khu vực tối đa 100 ký tự'),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Mô tả tối đa 3000 ký tự'),

  body('status')
    .optional()
    .isIn(['available', 'rented'])
    .withMessage('Trạng thái chỉ nhận available hoặc rented'),

  body('amenity_ids')
    .optional()
    .isArray()
    .withMessage('Danh sách tiện ích không hợp lệ'),
];

const updateStatusValidator = [
  body('status').isIn(['available','rented']).withMessage('Trạng thái không hợp lệ'),
];
// ensure selected amenities are valid integer keys
createRoomValidator.push(
  body('amenity_ids.*').isInt({min:1}).withMessage('ID tiện ích không hợp lệ')
);
module.exports = {
  roomIdParamValidator,
  createRoomValidator, updateStatusValidator,
};
