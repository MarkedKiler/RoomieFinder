const dotenv = require('dotenv');

dotenv.config();

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  brevoApiKey: process.env.BREVO_API_KEY || '',
  mailWebhookUrl: process.env.MAIL_WEBHOOK_URL || '',
  mailWebhookSecret: process.env.MAIL_WEBHOOK_SECRET || '',
  mailFrom: process.env.MAIL_FROM || process.env.SMTP_USER || '',
  otpExpiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES) || 10,
};

if (!env.databaseUrl) {
  console.warn('[WARN] Thiếu biến môi trường DATABASE_URL trong file .env');
}

if (!env.jwtSecret && env.nodeEnv === 'production') {
  throw new Error('Thiếu biến môi trường JWT_SECRET');
}

module.exports = env;
