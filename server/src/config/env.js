const dotenv = require('dotenv');

dotenv.config();

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.databaseUrl) {
  console.warn('[WARN] Thiếu biến môi trường DATABASE_URL trong file .env');
}

if (!env.jwtSecret && env.nodeEnv === 'production') {
  throw new Error('Thiếu biến môi trường JWT_SECRET');
}

module.exports = env;
