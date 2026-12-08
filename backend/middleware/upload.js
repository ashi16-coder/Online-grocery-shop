const path = require('path');
const multer = require('multer');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename(req, file, callback) {
    const safeName = path.parse(file.originalname).name.replace(/[^a-z0-9_-]/gi, '-');
    callback(null, `${Date.now()}-${safeName}${path.extname(file.originalname).toLowerCase()}`);
  }
});

module.exports = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
      return callback(Object.assign(new Error('Only JPEG, PNG, WEBP, or GIF images are allowed'), { status: 400 }));
    }
    callback(null, true);
  }
});
