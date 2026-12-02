require('dotenv').config({ quiet: true });
const path = require('node:path');
module.exports = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '127.0.0.1',
  uploadDir: path.resolve(process.env.UPLOAD_DIR || 'uploads/products'),
};
