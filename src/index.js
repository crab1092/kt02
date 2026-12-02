const express = require('express');
const config = require('./config');
const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const products = require('./routes/products');

module.exports = function createApp({ uploadDir = config.uploadDir } = {}) {
  const app = express();
  app.use(logger);
  app.use(express.json({ limit: '10kb' }));
  app.use('/uploads/products', express.static(uploadDir, { index: false }));
  app.use('/api/products', products(uploadDir));
  app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));
  app.use(errorHandler);
  return app;
};
