const nodemailer = require('nodemailer');
const env = require('../config/env');
const ApiError = require('./ApiError');

let cachedTransporter = null;

const isWebhookConfigured = () => Boolean(env.mailWebhookUrl && env.mailWebhookUrl.trim());

const isBrevoConfigured = () => Boolean(env.brevoApiKey && env.brevoApiKey.trim());

const isSmtpConfigured = () => {
  if (!env.smtpUser || !env.smtpPass) return false;
  if (env.smtpUser === 'your_gmail@gmail.com') return false;
  if (env.smtpPass === 'your_16_char_app_password') return false;
  return true;
};

const parseSender = (rawFrom, fallbackEmail) => {
  const match = String(rawFrom || '').match(/^(.*)<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^"|"$/g, '') || 'Roomie Finder',
      email: match[2].trim(),
    };
  }
  return {
    name: 'Roomie Finder',
    email: String(rawFrom || fallbackEmail || '').trim(),
  };
};

const getTransporter = () => {
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }

  return cachedTransporter;
};

const sendViaWebhook = async ({ to, subject, text, html }) => {
  const response = await fetch(env.mailWebhookUrl.trim(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      secret: env.mailWebhookSecret || '',
      to,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new ApiError(502, `Gửi email qua Google Apps Script thất bại: ${errText}`);
  }

  const rawText = await response.text();
  try {
    const parsed = JSON.parse(rawText);
    if (parsed && parsed.ok === false) {
      throw new ApiError(502, parsed.error || 'Google Apps Script từ chối gửi email');
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
  }
};

const sendViaBrevo = async ({ to, subject, text, html }) => {
  const sender = parseSender(env.mailFrom, env.smtpUser);
  if (!sender.email) {
    throw new ApiError(500, 'Thiếu MAIL_FROM hoặc SMTP_USER để làm email người gửi Brevo');
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': env.brevoApiKey.trim(),
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new ApiError(502, `Gửi email qua Brevo thất bại: ${errBody}`);
  }
};

const sendEmail = async ({ to, subject, text, html }) => {
  if (isWebhookConfigured()) {
    await sendViaWebhook({ to, subject, text, html });
    return { sentViaEmail: true };
  }

  if (isBrevoConfigured()) {
    await sendViaBrevo({ to, subject, text, html });
    return { sentViaEmail: true };
  }

  if (!isSmtpConfigured()) {
    console.info(`[MAILER DEMO] Chưa cấu hình mail server — Tới: ${to} | Chủ đề: ${subject}`);
    return { sentViaEmail: false };
  }

  const transporter = getTransporter();
  const fromAddress = env.mailFrom || env.smtpUser;

  await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html,
  });

  return { sentViaEmail: true };
};

const sendVerificationOtpEmail = async ({ to, fullName, otpCode, expiresMinutes = 10 }) => {
  const subject = `[Tiện Trọ] Mã OTP xác thực tài khoản: ${otpCode}`;
  const text = `Xin chào ${fullName || 'bạn'}, mã OTP xác thực tài khoản của bạn là: ${otpCode} (hiệu lực ${expiresMinutes} phút).`;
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

  const result = await sendEmail({ to, subject, text, html });
  if (!result.sentViaEmail) {
    console.info(`[MAILER DEMO] OTP xác thực cho ${to}: ${otpCode}`);
    return {
      sentViaEmail: false,
      devOtp: env.nodeEnv !== 'production' ? otpCode : undefined,
    };
  }
  return result;
};

const sendLandlordDecisionEmail = async ({ to, fullName, displayName, approved }) => {
  if (!to) return { sentViaEmail: false };

  const subject = approved
    ? `[Tiện Trọ] Hồ sơ chủ trọ "${displayName}" đã được phê duyệt`
    : `[Tiện Trọ] Đơn đăng ký chủ trọ "${displayName}" đã bị từ chối`;

  const text = approved
    ? `Xin chào ${fullName || 'bạn'}, hồ sơ chủ trọ "${displayName}" của bạn đã được quản trị viên phê duyệt. Bạn có thể đăng tin cho thuê ngay trên Tiện Trọ.`
    : `Xin chào ${fullName || 'bạn'}, đơn đăng ký chủ trọ "${displayName}" của bạn chưa đạt yêu cầu và đã bị từ chối. Tài khoản người dùng của bạn vẫn hoạt động bình thường và bạn có thể cập nhật đăng ký lại sau.`;

  const html = approved
    ? `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #bbf7d0; border-radius: 12px;">
        <h2 style="color: #16a34a; margin-top: 0;">Chúc mừng! Hồ sơ chủ trọ đã được duyệt</h2>
        <p>Xin chào <strong>${fullName || 'bạn'}</strong>,</p>
        <p>Hồ sơ chủ trọ <strong>${displayName}</strong> của bạn đã được quản trị viên xác minh thành công.</p>
        <p>Tin phòng của bạn sẽ hiển thị huy hiệu <strong>Đã xác thực</strong> để tăng độ tin cậy với người tìm trọ.</p>
      </div>
    `
    : `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #fecaca; border-radius: 12px;">
        <h2 style="color: #dc2626; margin-top: 0;">Thông báo đơn đăng ký chủ trọ</h2>
        <p>Xin chào <strong>${fullName || 'bạn'}</strong>,</p>
        <p>Rất tiếc, đơn đăng ký chủ trọ <strong>${displayName}</strong> của bạn chưa được phê duyệt và đã bị từ chối.</p>
        <p>Tài khoản của bạn vẫn được giữ nguyên với vai trò <strong>Người tìm trọ</strong>. Bạn có thể kiểm tra lại thông tin (CCCD, SĐT, địa chỉ) và gửi đăng ký mới bất kỳ lúc nào.</p>
      </div>
    `;

  return sendEmail({ to, subject, text, html });
};

module.exports = {
  isWebhookConfigured,
  isBrevoConfigured,
  isSmtpConfigured,
  sendVerificationOtpEmail,
  sendLandlordDecisionEmail,
};
