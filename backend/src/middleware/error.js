const multer = require('multer');
const { ZodError } = require('zod');
const mongoose = require('mongoose');

const notFound = (req, res) => res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.path}` } });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  let status = err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err instanceof ZodError) {
    status = 400;
    message = err.issues[0]?.message || 'Invalid input';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err instanceof multer.MulterError) {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 1 MB)' : err.message;
  } else if (err instanceof mongoose.Error.CastError) {
    status = 404;
    message = 'Resource not found';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Already exists';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Internal server error';
    details = undefined;
  }
  res.status(status).json({ error: { message, ...(details ? { details } : {}) } });
};

module.exports = { notFound, errorHandler };
