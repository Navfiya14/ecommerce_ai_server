/**
 * Product Controller
 * Handles CRUD operations for products, search, filtering, and reviews
 */

const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @desc    Create a new product
 * @route   POST /api/products
 * @access  Private (Admin/Moderator)
 */
const createProduct = asyncHandler(async (req, res) => {
  const productData = {
    ...req.body,
    createdBy: req.user._id
  };

  const product = await Product.create(productData);
  await product.populate('createdBy', 'firstName lastName');

  ApiResponse.created(res, 'Product created successfully', product);
});

/**
 * @desc    Get all products with filtering, sorting, and pagination
 * @route   GET /api/products
 * @access  Public
 */
const getProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 12,
    sort = '-createdAt',
    category,
    minPrice,
    maxPrice,
    search,
    featured,
    inStock,
    brand
  } = req.query;

  // Build filter object
  const filter = { isActive: true };

  if (category) {
    filter.category = category;
  }

  if (brand) {
    filter.brand = new RegExp(brand, 'i');
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = parseFloat(maxPrice);
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  if (inStock === 'true') {
    filter['inventory.quantity'] = { $gt: 0 };
  }

  if (search) {
    filter.$text = { $search: search };
  }

  // Build sort object
  let sortOption = {};
  if (sort) {
    const sortFields = sort.split(',');
    sortFields.forEach(field => {
      if (field.startsWith('-')) {
        sortOption[field.substring(1)] = -1;
      } else {
        sortOption[field] = 1;
      }
    });
  }

  // Execute query with pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sortOption)
      .limit(parseInt(limit))
      .skip(skip)
      .populate('createdBy', 'firstName lastName'),
    Product.countDocuments(filter)
  ]);

  ApiResponse.paginated(res, products, parseInt(page), parseInt(limit), total, 'Products retrieved successfully');
});

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await Product.findById(id)
    .populate('createdBy', 'firstName lastName')
    .populate('reviews.user', 'firstName lastName avatar');

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  if (!product.isActive) {
    throw ApiError.notFound('Product not found');
  }

  ApiResponse.ok(res, 'Product retrieved successfully', product);
});

/**
 * @desc    Update a product
 * @route   PUT /api/products/:id
 * @access  Private (Admin/Moderator)
 */
const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await Product.findById(id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  // Update fields
  const updateFields = [
    'name', 'description', 'price', 'comparePrice', 'images',
    'category', 'subcategory', 'brand', 'inventory', 'attributes',
    'variants', 'tags', 'isActive', 'isFeatured', 'weight', 'dimensions', 'seo'
  ];

  updateFields.forEach(field => {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  });

  await product.save();
  await product.populate('createdBy', 'firstName lastName');

  ApiResponse.ok(res, 'Product updated successfully', product);
});

/**
 * @desc    Delete a product (soft delete by setting isActive to false)
 * @route   DELETE /api/products/:id
 * @access  Private (Admin)
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await Product.findById(id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  product.isActive = false;
  await product.save();

  ApiResponse.ok(res, 'Product deleted successfully');
});

/**
 * @desc    Get featured products
 * @route   GET /api/products/featured
 * @access  Public
 */
const getFeaturedProducts = asyncHandler(async (req, res) => {
  const { limit = 8 } = req.query;

  const products = await Product.find({ isFeatured: true, isActive: true })
    .sort('-createdAt')
    .limit(parseInt(limit));

  ApiResponse.ok(res, 'Featured products retrieved successfully', products);
});

/**
 * @desc    Get products by category
 * @route   GET /api/products/category/:category
 * @access  Public
 */
const getProductsByCategory = asyncHandler(async (req, res) => {
  const { category } = req.params;
  const { page = 1, limit = 12, sort = '-createdAt' } = req.query;

  const validCategories = ['electronics', 'fashion', 'home', 'sports', 'beauty', 'toys', 'books', 'automotive', 'other'];
  
  if (!validCategories.includes(category)) {
    throw ApiError.badRequest('Invalid category');
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [products, total] = await Promise.all([
    Product.find({ category, isActive: true })
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip),
    Product.countDocuments({ category, isActive: true })
  ]);

  ApiResponse.paginated(res, products, parseInt(page), parseInt(limit), total, 'Products retrieved successfully');
});

/**
 * @desc    Search products
 * @route   GET /api/products/search
 * @access  Public
 */
const searchProducts = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = 12 } = req.query;

  if (!q || q.trim().length < 2) {
    throw ApiError.badRequest('Search query must be at least 2 characters');
  }

  const result = await Product.search(q, {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { score: { $meta: 'textScore' } }
  });

  ApiResponse.paginated(res, result.products, parseInt(page), parseInt(limit), result.total, 'Search results');
});

/**
 * @desc    Add a review to a product
 * @route   POST /api/products/:id/reviews
 * @access  Private
 */
const addReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  const product = await Product.findById(id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  // Check if user already reviewed
  const existingReview = product.reviews.find(
    review => review.user.toString() === req.user._id.toString()
  );

  if (existingReview) {
    // Update existing review
    existingReview.rating = rating;
    existingReview.comment = comment;
    existingReview.createdAt = new Date();
  } else {
    // Add new review
    product.reviews.push({
      user: req.user._id,
      rating,
      comment
    });
  }

  await product.save();
  await product.updateAverageRating();
  await product.populate('reviews.user', 'firstName lastName avatar');

  ApiResponse.created(res, 'Review added successfully', product.reviews);
});

/**
 * @desc    Delete a review
 * @route   DELETE /api/products/:id/reviews/:reviewId
 * @access  Private (Review owner or Admin)
 */
const deleteReview = asyncHandler(async (req, res) => {
  const { id, reviewId } = req.params;

  const product = await Product.findById(id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  const review = product.reviews.id(reviewId);

  if (!review) {
    throw ApiError.notFound('Review not found');
  }

  // Check if user is review owner or admin
  const isOwner = review.user.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw ApiError.forbidden('You can only delete your own reviews');
  }

  product.reviews.pull(reviewId);
  await product.save();
  await product.updateAverageRating();

  ApiResponse.ok(res, 'Review deleted successfully');
});

/**
 * @desc    Get related products
 * @route   GET /api/products/:id/related
 * @access  Public
 */
const getRelatedProducts = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { limit = 4 } = req.query;

  const product = await Product.findById(id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  const relatedProducts = await Product.find({
    _id: { $ne: id },
    category: product.category,
    isActive: true
  })
    .limit(parseInt(limit));

  ApiResponse.ok(res, 'Related products retrieved successfully', relatedProducts);
});

/**
 * @desc    Get product categories with counts
 * @route   GET /api/products/categories
 * @access  Public
 */
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  const formattedCategories = categories.map(cat => ({
    name: cat._id,
    count: cat.count
  }));

  ApiResponse.ok(res, 'Categories retrieved successfully', formattedCategories);
});

module.exports = {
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
};
