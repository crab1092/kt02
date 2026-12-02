const multer = require('multer');

const formats = {
  'image/png': { extension: 'png', magic: Buffer.from('89504e470d0a1a0a', 'hex') },
  'image/jpeg': { extension: 'jpg', magic: Buffer.from('ffd8ff', 'hex') },
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 },
  fileFilter(req, file, callback) {
    callback(formats[file.mimetype] ? null :
      Object.assign(new Error('Допустимы только JPEG и PNG'), { status: 415 }), Boolean(formats[file.mimetype]));
  },
}).single('image');

function extension(file) {
  const format = file && formats[file.mimetype];
  if (!format || !file.buffer.subarray(0, format.magic.length).equals(format.magic)) {
    throw Object.assign(new Error('Ожидается JPEG или PNG в поле image'), { status: file ? 415 : 400 });
  }
  return format.extension;
}

module.exports = { upload, extension };
