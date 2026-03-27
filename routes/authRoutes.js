/**
 * Authentication Routes
 * Defines routes for user authentication and profile management
 */

const express = require('express');
const router = express.Router();

// Controller imports
const {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  refreshToken,
  logout,
  addAddress,
  getAddresses,
  deleteAddress,
  toggleWishlist,
  getWishlist
} = require('../controllers/authController');

// Middleware imports
const { authenticate } = require('../middleware/auth');
const { authValidation } = require('../middleware/validator');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', authValidation.register, register);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', authValidation.login, login);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh', refreshToken);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', authenticate, logout);

/**
 * @route   GET /api/auth/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', authenticate, getProfile);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', authenticate, authValidation.updateProfile, updateProfile);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change password
 * @access  Private
 */
router.put('/change-password', authenticate, authValidation.changePassword, changePassword);

/**
 * @route   GET /api/auth/addresses
 * @desc    Get user addresses
 * @access  Private
 */
router.get('/addresses', authenticate, getAddresses);

/**
 * @route   POST /api/auth/addresses
 * @desc    Add new address
 * @access  Private
 */
router.post('/addresses', authenticate, addAddress);

/**
 * @route   DELETE /api/auth/addresses/:addressId
 * @desc    Delete address
 * @access  Private
 */
router.delete('/addresses/:addressId', authenticate, deleteAddress);

/**
 * @route   GET /api/auth/wishlist
 * @desc    Get user wishlist
 * @access  Private
 */
router.get('/wishlist', authenticate, getWishlist);

/**
 * @route   POST /api/auth/wishlist/:productId
 * @desc    Toggle product in wishlist
 * @access  Private
 */
router.post('/wishlist/:productId', authenticate, toggleWishlist);

module.exports = router;
