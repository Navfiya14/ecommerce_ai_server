/**
 * Authentication Controller
 * Handles user registration, login, profile management, and token operations
 */

const User = require('../models/User');
const { generateTokens, verifyRefreshToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw ApiError.conflict('An account with this email already exists');
  }

  // Create new user
  const user = await User.create({
    firstName,
    lastName,
    email: email.toLowerCase(),
    password,
    phone
  });

  // Generate tokens
  const tokens = generateTokens(user);

  // Return user data (excluding password)
  const userData = user.getPublicProfile();

  ApiResponse.created(res, 'Account created successfully', {
    user: userData,
    tokens: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900 // 15 minutes in seconds
    }
  });
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body;

  // Find user with password
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // Check if account is active
  if (!user.isActive) {
    throw ApiError.unauthorized('Your account has been deactivated. Please contact support.');
  }

  // Verify password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // Update last login
  await user.updateLastLogin();

  // Generate tokens
  const tokens = generateTokens(user);

  // Set refresh token expiration based on remember me
  const refreshTokenExpire = remember ? '30d' : '7d';

  // Return user data
  const userData = user.getPublicProfile();

  ApiResponse.ok(res, 'Login successful', {
    user: userData,
    tokens: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900, // 15 minutes in seconds
      refreshExpiresIn: remember ? 2592000 : 604800 // 30 days or 7 days
    }
  });
});

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('wishlist', 'name price images');

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  ApiResponse.ok(res, 'Profile retrieved successfully', user.getPublicProfile());
});

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone, avatar } = req.body;

  const updateData = {};
  if (firstName) updateData.firstName = firstName;
  if (lastName) updateData.lastName = lastName;
  if (phone) updateData.phone = phone;
  if (avatar) updateData.avatar = avatar;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    updateData,
    { new: true, runValidators: true }
  );

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  ApiResponse.ok(res, 'Profile updated successfully', user.getPublicProfile());
});

/**
 * @desc    Change password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Get user with password
  const user = await User.findById(req.user._id).select('+password');

  // Verify current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // Generate new tokens
  const tokens = generateTokens(user);

  ApiResponse.ok(res, 'Password changed successfully', {
    tokens: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900
    }
  });
});

/**
 * @desc    Refresh access token
 * @route   POST /api/auth/refresh
 * @access  Public (with refresh token)
 */
const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw ApiError.badRequest('Refresh token is required');
  }

  try {
    // Verify refresh token
    const decoded = verifyRefreshToken(token);

    // Check if user exists
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Invalid refresh token');
    }

    // Generate new tokens
    const tokens = generateTokens(user);

    ApiResponse.ok(res, 'Token refreshed successfully', {
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: 900
      }
    });
  } catch (error) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }
});

/**
 * @desc    Logout user (invalidate token on client side)
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = asyncHandler(async (req, res) => {
  // In a more advanced implementation, you might want to blacklist the token
  // For now, we just return success and let the client remove the token
  ApiResponse.ok(res, 'Logged out successfully');
});

/**
 * @desc    Add address to user
 * @route   POST /api/auth/addresses
 * @access  Private
 */
const addAddress = asyncHandler(async (req, res) => {
  const { street, city, state, zipCode, country, isDefault } = req.body;

  const user = await User.findById(req.user._id);

  // If setting as default, unset other defaults
  if (isDefault) {
    user.addresses.forEach(addr => addr.isDefault = false);
  }

  user.addresses.push({
    street,
    city,
    state,
    zipCode,
    country: country || 'USA',
    isDefault: isDefault || false
  });

  await user.save();

  ApiResponse.created(res, 'Address added successfully', user.addresses);
});

/**
 * @desc    Get user addresses
 * @route   GET /api/auth/addresses
 * @access  Private
 */
const getAddresses = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  ApiResponse.ok(res, 'Addresses retrieved successfully', user.addresses);
});

/**
 * @desc    Delete address
 * @route   DELETE /api/auth/addresses/:addressId
 * @access  Private
 */
const deleteAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;

  const user = await User.findById(req.user._id);
  
  const addressIndex = user.addresses.findIndex(
    addr => addr._id.toString() === addressId
  );

  if (addressIndex === -1) {
    throw ApiError.notFound('Address not found');
  }

  user.addresses.splice(addressIndex, 1);
  await user.save();

  ApiResponse.ok(res, 'Address deleted successfully', user.addresses);
});

/**
 * @desc    Add/remove product from wishlist
 * @route   POST /api/auth/wishlist/:productId
 * @access  Private
 */
const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const user = await User.findById(req.user._id);

  const wishlistIndex = user.wishlist.indexOf(productId);
  let message;

  if (wishlistIndex === -1) {
    user.wishlist.push(productId);
    message = 'Product added to wishlist';
  } else {
    user.wishlist.splice(wishlistIndex, 1);
    message = 'Product removed from wishlist';
  }

  await user.save();
  await user.populate('wishlist', 'name price images');

  ApiResponse.ok(res, message, user.wishlist);
});

/**
 * @desc    Get wishlist
 * @route   GET /api/auth/wishlist
 * @access  Private
 */
const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('wishlist', 'name price images category ratings');

  ApiResponse.ok(res, 'Wishlist retrieved successfully', user.wishlist);
});

module.exports = {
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
};
