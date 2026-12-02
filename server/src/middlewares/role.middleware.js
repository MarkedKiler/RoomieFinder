const ApiError = require('../utils/ApiError');

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Bạn chưa đăng nhập'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'Bạn không có quyền thực hiện chức năng này'));
    }

    return next();
  };
};

module.exports = {
  requireRole,
};
