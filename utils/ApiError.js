/**
 * Custom API Error Class
 * Extends Error to provide structured error responses
 */

class ApiError extends Error {
  constructor(statusCode, message, errors = [], isOperational = true, stack = '') {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = isOperational;
    this.errors = errors;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Create a 400 Bad Request error
   */
  static badRequest(message, errors = []) {
    return new ApiError(400, message, errors);
  }

  /**
   * Create a 401 Unauthorized error
   */
  static unauthorized(message = 'Unauthorized access') {
    return new ApiError(401, message);
  }

  /**
   * Create a 403 Forbidden error
   */
  static forbidden(message = 'Access forbidden') {
    return new ApiError(403, message);
  }

  /**
   * Create a 404 Not Found error
   */
  static notFound(message = 'Resource not found') {
    return new ApiError(404, message);
  }

  /**
   * Create a 409 Conflict error
   */
  static conflict(message = 'Resource already exists') {
    return new ApiError(409, message);
  }

  /**
   * Create a 422 Validation Error
   */
  static validationError(message = 'Validation failed', errors = []) {
    return new ApiError(422, message, errors);
  }

  /**
   * Create a 500 Internal Server Error
   */
  static internal(message = 'Internal server error') {
    return new ApiError(500, message, [], false);
  }
}

module.exports = ApiError;
