const bcrypt = require('bcrypt');
const { pool } = require('../src/config/db');

const DEFAULT_PASSWORD = process.argv[2] || '123456';
const SALT_ROUNDS = 10;

const resetSeedPasswords = async () => {
  try {
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, SALT_ROUNDS);

    const result = await pool.query(
      `UPDATE users
       SET password_hash = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE email LIKE '%@roomfinder.vn'`,
      [passwordHash]
    );

    console.log(
      `[SEED] Đã cập nhật mật khẩu "${DEFAULT_PASSWORD}" (bcrypt) cho ${result.rowCount} tài khoản.`
    );
  } catch (error) {
    console.error('[SEED] Lỗi khi reset mật khẩu seed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

resetSeedPasswords();
