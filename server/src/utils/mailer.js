const nodemailer = require('nodemailer');
const env = require('../config/env');
const ApiError = require('./ApiError');

let cachedTransporter = null;

const getTransporter = () => {
  if (!env.smtpUser || !env.smtpPass) {
    throw new ApiError(
      500,
      'Hệ thống chưa cấu hình SMTP_USER / SMTP_PASS trong server/.env để gửi Gmail OTP'
    );
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }

  return cachedTransporter;
};

const sendVerificationOtpEmail = async ({ to, fullName, otpCode, expiresMinutes = 10 }) => {
  const transporter = getTransporter();
  const fromAddress = env.mailFrom || env.smtpUser;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="color: #ea580c; margin-top: 0;">Xác thực tài khoản Tiện Trọ</h2>
      <p>Xin chào <strong>${fullName || 'bạn'}</strong>,</p>
      <p>Cảm ơn bạn đã đăng ký tài khoản. Vui lòng nhập mã OTP 6 số bên dưới để xác thực email của bạn:</p>
      <div style="margin: 24px 0; text-align: center;">
        <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 14px 28px; background: #fff7ed; color: #c2410c; border: 1px dashed #fb923c; border-radius: 10px;">
          ${otpCode}
        </span>
      </div>
      <p style="color: #475569; font-size: 14px;">Mã OTP có hiệu lực trong <strong>${expiresMinutes} phút</strong>. Nếu bạn không thực hiện đăng ký này, vui lòng bỏ qua email.</p>
    </div>
  `;

  await transporter.sendMail({
    from: fromAddress,
    to,
    subject: `[Tiện Trọ] Mã OTP xác thực tài khoản: ${otpCode}`,
    text: `Xin chào ${fullName || 'bạn'}, mã OTP xác thực tài khoản của bạn là: ${otpCode} (hiệu lực ${expiresMinutes} phút).`,
    html,
  });
};

module.exports = {
  sendVerificationOtpEmail,
};
