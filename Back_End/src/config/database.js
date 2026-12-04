const mongoose = require('mongoose');

async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Thieu cau hinh MONGODB_URI trong file .env');
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  const models = require('../models');
  await Promise.all(Object.values(models).map(model => model.init()));
  console.log(`Da ket noi MongoDB: ${mongoose.connection.name}`);
}

module.exports = connectDatabase;
