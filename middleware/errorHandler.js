/**
 * Global Error Handler Middleware
 * Catches all errors and formats them for consistent API responses
 */

const ApiError = require('../utils/ApiError');

/**
 * Handle Mongoose validation errors
 */
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map(val => val.message);
  return ApiError.validationError('Validation Error', errors);
};

/**
 * Handle Mongoose duplicate key errors
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return ApiError.conflict(`${field} '${value}' already exists.`);
};

/**
 * Handle Mongoose cast errors (invalid ObjectId)
 */
const handleCastError = (err) => {
  return ApiError.badRequest(`Invalid ${err.path}: ${err.value}`);
};

/**
 * Handle JWT errors
 */
const handleJWTError = () => {
  return ApiError.unauthorized('Invalid token. Please log in again.');
};

/**
 * Handle JWT expiration
 */
const handleJWTExpired = () => {
  return ApiError.unauthorized('Your token has expired. Please log in again.');
};

/**
 * Send error response in development mode
 */
const sendDevError = (err, res) => {
  res.status(err.statusCode || 500).json({
    success: false,
    status: err.status,
    message: err.message,
    errors: err.errors || [],
    stack: err.stack,
    error: err
  });
};

/**
 * Send error response in production mode
 */
const sendProdError = (err, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors || [],
      timestamp: new Date().toISOString()
    });
  } else {
    // Programming or other unknown error: don't leak error details
    console.error('ERROR 💥', err);
    res.status(500).json({
      success: false,
      message: 'Something went wrong',
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Log error for monitoring
  console.error({
    timestamp: new Date().toISOString(),
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip
  });

  if (process.env.NODE_ENV === 'development') {
    sendDevError(err, res);
  } else {
    let error = { ...err, message: err.message };

    if (err.name === 'ValidationError') error = handleValidationError(err);
    if (err.code === 11000) error = handleDuplicateKeyError(err);
    if (err.name === 'CastError') error = handleCastError(err);
    if (err.name === 'JsonWebTokenError') error = handleJWTError();
    if (err.name === 'TokenExpiredError') error = handleJWTExpired();

    sendProdError(error, res);
  }
};

/**
 * Handle unhandled routes
 */
const notFound = (req, res, next) => {
  next(ApiError.notFound(`Cannot find ${req.originalUrl} on this server`));
};

module.exports = {
  errorHandler,
  notFound
};
