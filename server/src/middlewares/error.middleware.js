const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi hệ thống';
  let errors = err.errors || null;

  // Xử lý lỗi phổ biến từ PostgreSQL
  if (err.code === '23505') {
    statusCode = 409;
    message = 'Dữ liệu đã tồn tại';
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Dữ liệu tham chiếu không hợp lệ';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Định dạng tham số không hợp lệ';
  }

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  const response = {
    success: false,
    message,
  };

  if (errors) {
    response.errors = errors;
  }

  res.status(statusCode).json(response);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
