/**
 * Middleware for handling undefined API routes (404 Not Found).
 */
function notFound(req, res, next) {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
}

/**
 * Centralized error-handling middleware.
 */
 // eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.status || err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  const isServerError = statusCode >= 500;
  const isProduction = process.env.NODE_ENV === 'production';

  res.status(statusCode).json({
    message: isProduction && isServerError
      ? 'Internal server error'
      : err.message,
    stack: isProduction ? undefined : err.stack,
  });
}

module.exports = { notFound, errorHandler };
