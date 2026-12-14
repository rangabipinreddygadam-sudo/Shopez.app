const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const User = require('../models/User');
const Order = require('../models/Order');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const DeliveryRule = require('../models/DeliveryRule');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/seller/products', authorize('seller', 'administrator'), async (req, res, next) => {
  try {
    const required = ['title', 'brand', 'category', 'price', 'originalPrice', 'image'];
    if (required.some((key) => req.body[key] === undefined || req.body[key] === '')) return res.status(400).json({ success: false, message: 'Title, brand, category, prices and image are required' });
    const price = Number(req.body.price);
    const originalPrice = Number(req.body.originalPrice);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(originalPrice) || originalPrice < price) return res.status(400).json({ success: false, message: 'Enter valid selling and original prices' });
    const product = await Product.create({
      title: String(req.body.title).trim(),
      brand: String(req.body.brand).trim(),
      category: String(req.body.category).trim(),
      subcategory: String(req.body.subcategory || '').trim(),
      price,
      originalPrice,
      discount: originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0,
      image: String(req.body.image).trim(),
      images: Array.isArray(req.body.images) ? req.body.images.slice(0, 8) : [],
      description: String(req.body.description || '').slice(0, 5000),
      inStock: req.body.inStock !== false,
      stockQuantity: Math.max(0, Math.min(9999, Number(req.body.stockQuantity || 0))),
      sellerName: req.user.name,
      specifications: req.body.specifications || {},
      colors: Array.isArray(req.body.colors) ? req.body.colors : [],
      sizes: Array.isArray(req.body.sizes) ? req.body.sizes : [],
      active: false,
      approved: false,
    });
    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/products', authorize('administrator'), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const filter = {};
    if (req.query.approved === 'true') filter.approved = true;
    if (req.query.approved === 'false') filter.approved = false;
    if (req.query.active === 'true') filter.active = true;
    if (req.query.active === 'false') filter.active = false;
    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/products/:id', authorize('administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Product not found' });
    const allowed = ['active', 'approved', 'featured', 'isBestSeller', 'isTrending', 'isNew', 'isLimitedOffer', 'price', 'originalPrice', 'discount', 'stockQuantity'];
    const update = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    });
    if (update.stockQuantity !== undefined) update.inStock = Number(update.stockQuantity) > 0;
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
});

router.patch('/seller/products/:id/inventory', authorize('seller', 'administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Product not found' });
    const stockQuantity = Number(req.body.stockQuantity);
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0 || stockQuantity > 9999) return res.status(400).json({ success: false, message: 'Stock quantity must be between 0 and 9999' });
    const product = await Product.findByIdAndUpdate(req.params.id, {
      stockQuantity,
      inStock: stockQuantity > 0,
    }, { new: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/categories', authorize('administrator'), async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/categories', authorize('administrator'), async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Category name is required' });
    const slug = String(req.body.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const category = await Category.create({
      name,
      slug,
      subcategories: Array.isArray(req.body.subcategories) ? req.body.subcategories : [],
      description: String(req.body.description || '').trim(),
      bannerImage: String(req.body.bannerImage || '').trim(),
      icon: String(req.body.icon || '').trim(),
      sortOrder: Number(req.body.sortOrder || 0),
    });
    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/categories/:id', authorize('administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Category not found' });
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    res.json({ success: true, category });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/brands', authorize('administrator'), async (req, res, next) => {
  try {
    const brands = await Brand.find().sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, brands });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/brands', authorize('administrator'), async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Brand name is required' });
    const brand = await Brand.create({
      name,
      slug: String(req.body.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      logo: String(req.body.logo || '').trim(),
      active: req.body.active !== false,
      sortOrder: Number(req.body.sortOrder || 0),
    });
    res.status(201).json({ success: true, brand });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/overview', authorize('administrator'), async (req, res, next) => {
  try {
    const [users, products, orders, pendingPayments] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ paymentStatus: 'pending' }),
    ]);
    res.json({ success: true, overview: { users, products, orders, pendingPayments } });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/users', authorize('administrator'), async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, users: users.map(({ password, resetPasswordTokenHash, resetPasswordExpires, ...safe }) => safe) });
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/users/:id/status', authorize('administrator'), async (req, res, next) => {
  try {
    if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ success: false, message: 'isActive must be a boolean' });
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
});

router.get('/delivery/assignments', authorize('delivery_partner', 'administrator'), async (req, res, next) => {
  try {
    const orders = await Order.find({
      orderStatus: { $in: ['confirmed', 'packed', 'shipped', 'out_for_delivery'] },
    }).sort({ createdAt: 1 }).populate('customer', 'name phone').lean();
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
});

router.get('/reviews/product/:productId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) return res.status(404).json({ success: false, message: 'Product not found' });
    const reviews = await Review.find({ product: req.params.productId }).sort({ createdAt: -1 }).populate('customer', 'name avatar').lean();
    res.json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
});

router.post('/reviews', protect, async (req, res, next) => {
  try {
    const productId = String(req.body.productId || '');
    const rating = Number(req.body.rating);
    if (!mongoose.isValidObjectId(productId) || !Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: 'A valid product and 1–5 rating are required' });
    const review = await Review.findOneAndUpdate(
      { product: productId, customer: req.user._id },
      { rating, title: String(req.body.title || '').slice(0, 120), comment: String(req.body.comment || '').slice(0, 2000) },
      { upsert: true, new: true, runValidators: true },
    );
    res.status(201).json({ success: true, review });
  } catch (error) {
    next(error);
  }
});

router.get('/notifications', protect, async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, notifications });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/delivery-rules', authorize('administrator'), async (req, res, next) => {
  try {
    const rules = await DeliveryRule.find().sort({ state: 1, district: 1, pincode: 1 }).lean();
    res.json({ success: true, rules });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/delivery-rules', authorize('administrator'), async (req, res, next) => {
  try {
    const pincode = String(req.body.pincode || '').trim();
    if (pincode && !/^[1-9][0-9]{5}$/.test(pincode)) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit PIN code' });
    const rule = await DeliveryRule.create({
      pincode: pincode || undefined,
      district: String(req.body.district || '').trim() || undefined,
      state: String(req.body.state || '').trim() || undefined,
      serviceable: req.body.serviceable !== false,
      codAvailable: req.body.codAvailable !== false,
      standardCharge: Math.max(0, Number(req.body.standardCharge || 79)),
      expressCharge: Math.max(0, Number(req.body.expressCharge || 149)),
      freeDeliveryThreshold: Math.max(0, Number(req.body.freeDeliveryThreshold || 499)),
      standardDays: Math.max(1, Number(req.body.standardDays || 5)),
      expressDays: Math.max(1, Number(req.body.expressDays || 2)),
    });
    res.status(201).json({ success: true, rule });
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/delivery-rules/:id', authorize('administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Delivery rule not found' });
    const allowed = ['serviceable', 'codAvailable', 'standardCharge', 'expressCharge', 'freeDeliveryThreshold', 'standardDays', 'expressDays'];
    const update = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    });
    const rule = await DeliveryRule.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!rule) return res.status(404).json({ success: false, message: 'Delivery rule not found' });
    res.json({ success: true, rule });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/location-orders', authorize('administrator'), async (req, res, next) => {
  try {
    const report = await Order.aggregate([
      { $group: { _id: { state: '$address.state', pincode: '$address.pincode' }, orders: { $sum: 1 }, revenue: { $sum: '$total' } } },
      { $sort: { orders: -1 } },
      { $limit: 100 },
    ]);
    res.json({ success: true, report });
  } catch (error) {
    next(error);
  }
});

router.patch('/notifications/:id/read', protect, async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.json({ success: true, notification });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
