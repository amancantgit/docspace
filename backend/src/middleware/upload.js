const multer = require('multer');
const config = require('../config');

// Files are parsed in memory and never written to disk.
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxImportBytes, files: 1 },
}).single('file');
