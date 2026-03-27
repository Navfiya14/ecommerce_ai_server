/**
 * API Response Helper
 * Standardizes API response format across the application
 */

class ApiResponse {
  /**
   * Create a success response
   * @param {Object} res - Express response object
   * @param {Number} statusCode - HTTP status code
   * @param {String} message - Success message
   * @param {*} data - Response data
   * @param {Object} meta - Additional metadata (pagination, etc.)
   */
  static success(res, statusCode = 200, message = 'Success', data = null, meta = null) {
    const response = {
      success: true,
      message,
      timestamp: new Date().toISOString()
    };

    if (data !== null) {
      response.data = data;
    }

    if (meta !== null) {
      response.meta = meta;
    }

    return res.status(statusCode).json(response);
  }

  /**
   * Create a 200 OK response
   */
  static ok(res, message = 'Success', data = null, meta = null) {
    return this.success(res, 200, message, data, meta);
  }

  /**
   * Create a 201 Created response
   */
  static created(res, message = 'Resource created successfully', data = null) {
    return this.success(res, 201, message, data);
  }

  /**
   * Create a 204 No Content response
   */
  static noContent(res) {
    return res.status(204).send();
  }

  /**
   * Create a paginated response
   */
  static paginated(res, data, page, limit, total, message = 'Success') {
    const totalPages = Math.ceil(total / limit);
    
    return this.success(res, 200, message, data, {
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  }
}

module.exports = ApiResponse;
