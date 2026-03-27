/**
 * Product Routes
 * Defines routes for product CRUD operations, search, and reviews
 */

const express = require('express');
const router = express.Router();

// Controller imports
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getProductsByCategory,
  searchProducts,
  addReview,
  deleteReview,
  getRelatedProducts,
  getCategories
} = require('../controllers/productController');

// Middleware imports
const { authenticate, authorize } = require('../middleware/auth');
const { productValidation } = require('../middleware/validator');

/**
 * @route   GET /api/products/categories
 * @desc    Get all categories with product counts
 * @access  Public
 */
router.get('/categories', getCategories);

/**
 * @route   GET /api/products/featured
 * @desc    Get featured products
 * @access  Public
 */
router.get('/featured', getFeaturedProducts);

/**
 * @route   GET /api/products/search
 * @desc    Search products
 * @access  Public
 */
router.get('/search', searchProducts);

/**
 * @route   GET /api/products/category/:category
 * @desc    Get products by category
 * @access  Public
 */
router.get('/category/:category', getProductsByCategory);

/**
 * @route   GET /api/products
 * @desc    Get all products with filtering and pagination
 * @access  Public
 */
router.get('/', productValidation.list, getProducts);

/**
 * @route   POST /api/products
 * @desc    Create a new product
 * @access  Private (Admin/Moderator)
 */
router.post(
  '/',
  authenticate,
  authorize('admin', 'moderator'),
  productValidation.create,
  createProduct
);

/**
 * @route   GET /api/products/:id
 * @desc    Get single product by ID
 * @access  Public
 */
router.get('/:id', productValidation.getById, getProductById);

/**
 * @route   PUT /api/products/:id
 * @desc    Update a product
 * @access  Private (Admin/Moderator)
 */
router.put(
  '/:id',
  authenticate,
  authorize('admin', 'moderator'),
  productValidation.update,
  updateProduct
);

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete a product (soft delete)
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  productValidation.getById,
  deleteProduct
);

/**
 * @route   GET /api/products/:id/related
 * @desc    Get related products
 * @access  Public
 */
router.get('/:id/related', productValidation.getById, getRelatedProducts);

/**
 * @route   POST /api/products/:id/reviews
 * @desc    Add a review to product
 * @access  Private
 */
router.post('/:id/reviews', authenticate, productValidation.getById, addReview);

/**
 * @route   DELETE /api/products/:id/reviews/:reviewId
 * @desc    Delete a review
 * @access  Private (Review owner or Admin)
 */
router.delete('/:id/reviews/:reviewId', authenticate, deleteReview);

module.exports = router;
