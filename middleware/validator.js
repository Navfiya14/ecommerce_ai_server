/**
 * Request Validation Middleware
 * Validates incoming request data using express-validator
 */

const { body, param, query, validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.path,
      message: err.msg,
      value: err.value
    }));
    throw ApiError.validationError('Validation failed', errorMessages);
  }
  next();
};

/**
 * Auth validation rules
 */
const authValidation = {
  register: [
    body('firstName')
      .trim()
      .notEmpty().withMessage('First name is required')
      .isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),
    body('lastName')
      .trim()
      .notEmpty().withMessage('Last name is required')
      .isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Please enter a valid email')
      .normalizeEmail(),
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
      .matches(/[0-9]/).withMessage('Password must contain at least one number'),
    body('phone')
      .trim()
      .notEmpty().withMessage('Phone number is required')
      .matches(/^[+]?[\d\s\-()]{7,}$/).withMessage('Please enter a valid phone number'),
    handleValidationErrors
  ],

  login: [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Please enter a valid email')
      .normalizeEmail(),
    body('password')
      .notEmpty().withMessage('Password is required'),
    handleValidationErrors
  ],

  updateProfile: [
    body('firstName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),
    body('lastName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),
    body('phone')
      .optional()
      .trim()
      .matches(/^[+]?[\d\s\-()]{7,}$/).withMessage('Please enter a valid phone number'),
    handleValidationErrors
  ],

  changePassword: [
    body('currentPassword')
      .notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .notEmpty().withMessage('New password is required')
      .isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
      .matches(/[A-Z]/).withMessage('New password must contain at least one uppercase letter')
      .matches(/[0-9]/).withMessage('New password must contain at least one number'),
    handleValidationErrors
  ]
};

/**
 * Product validation rules
 */
const productValidation = {
  create: [
    body('name')
      .trim()
      .notEmpty().withMessage('Product name is required')
      .isLength({ max: 200 }).withMessage('Product name cannot exceed 200 characters'),
    body('description')
      .trim()
      .notEmpty().withMessage('Product description is required'),
    body('price')
      .notEmpty().withMessage('Price is required')
      .isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('category')
      .trim()
      .notEmpty().withMessage('Category is required')
      .isIn(['electronics', 'fashion', 'home', 'sports', 'beauty', 'toys', 'books', 'automotive', 'other'])
      .withMessage('Invalid category'),
    body('inventory.quantity')
      .optional()
      .isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
    handleValidationErrors
  ],

  update: [
    param('id')
      .isMongoId().withMessage('Invalid product ID'),
    body('name')
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage('Product name cannot exceed 200 characters'),
    body('price')
      .optional()
      .isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('category')
      .optional()
      .isIn(['electronics', 'fashion', 'home', 'sports', 'beauty', 'toys', 'books', 'automotive', 'other'])
      .withMessage('Invalid category'),
    handleValidationErrors
  ],

  getById: [
    param('id')
      .isMongoId().withMessage('Invalid product ID'),
    handleValidationErrors
  ],

  list: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('sort')
      .optional()
      .isIn(['price', '-price', 'name', '-name', 'createdAt', '-createdAt', 'ratings.average', '-ratings.average'])
      .withMessage('Invalid sort parameter'),
    query('minPrice')
      .optional()
      .isFloat({ min: 0 }).withMessage('Min price must be positive'),
    query('maxPrice')
      .optional()
      .isFloat({ min: 0 }).withMessage('Max price must be positive'),
    handleValidationErrors
  ]
};

module.exports = {
  authValidation,
  productValidation,
  handleValidationErrors
};
