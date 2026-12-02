const jwt = require('jsonwebtoken');
const env = require('../config/env');

const getJwtSecret = () => {
  if (!env.jwtSecret) {
    throw new Error('Thiếu biến môi trường JWT_SECRET trong file .env');
  }
  return env.jwtSecret;
};

const signToken = (payload) => {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
};

const verifyJwtToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

module.exports = {
  signToken,
  verifyJwtToken,
};
