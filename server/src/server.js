const app = require('./app');
const env = require('./config/env');
const { testConnection } = require('./config/db');

const startServer = async () => {
  try {
    await testConnection();
    app.listen(env.port, () => {
      console.log(`[SERVER] Đang chạy tại http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('[SERVER] Khởi động thất bại:', error.message);
    process.exit(1);
  }
};

startServer();
