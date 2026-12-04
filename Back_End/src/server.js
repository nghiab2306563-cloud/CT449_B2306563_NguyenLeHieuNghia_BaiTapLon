const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDatabase = require('./config/database');
const app = require('./app');

async function start() {
  require('./config/auth').authSecret();
  await connectDatabase();
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT phai la so nguyen tu 1 den 65535.');
  }
  const server = app.listen(port, () => {
    console.log(`Server dang chay tai http://localhost:${port}`);
  });
  server.on('error', async (err) => {
    console.error(`Khong the chay server: ${err.message}`);
    await mongoose.disconnect();
    process.exitCode = 1;
  });

  function shutdown() {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(async (err) => {
  console.error(`Khoi dong that bai: ${err.message}`);
  await mongoose.disconnect();
  process.exitCode = 1;
});
