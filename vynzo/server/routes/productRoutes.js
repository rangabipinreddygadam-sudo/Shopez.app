const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

const router = express.Router();

const requireDatabase = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ success: false, message: 'Catalogue database is unavailable' });
    return false;
  }
  return true;
};

const parseNumber = (value, name, min, max) => {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || (max !== undefined && number > max)) {
    throw new Error(`Invalid ${name}`);
  }
  return number;
};

const parseInteger = (value, name, min, max) => {
  const number = parseNumber(value, name, min, max);
  if (number !== undefined && !Number.isInteger(number)) {
    throw new Error(`Invalid ${name}`);
  }
  return number;
};

router.get('/categories', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const Category = require('../models/Category');
    const categories = await Category.find().sort({ name: 1 }).lean();
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((item) => [item._id, item.count]));
    res.json({
      success: true,
      categories: categories.map((category) => ({
        ...category,
        productCount: countMap.get(category.name) || 0,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/products/suggestions', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ success: true, suggestions: [] });
    if (q.length > 100) throw new Error('Search term is too long');

    const suggestions = await Product.find(
      { $or: [
        { title: { $regex: q, $options: 'i' } },
        { brand: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ] },
      { title: 1, brand: 1, category: 1, image: 1, price: 1 },
    ).limit(7).lean();

    res.json({ success: true, suggestions });
  } catch (error) {
    next(error);
  }
});

router.get('/categories/:slug', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const Category = require('../models/Category');
    const category = await Category.findOne({ slug: String(req.params.slug).toLowerCase() }).lean();
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    const products = await Product.countDocuments({ category: category.name });
    res.json({ success: true, category: { ...category, productCount: products } });
  } catch (error) {
    next(error);
  }
});

router.get('/brands', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const Brand = require('../models/Brand');
    const brands = await Brand.find({ active: true }).sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, brands: brands.map((brand) => brand.name) });
  } catch (error) {
    next(error);
  }
});

router.get('/products/brands', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const counts = await Product.aggregate([
      { $match: { brand: { $nin: ['', null] } } },
      { $group: { _id: '$brand', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({
      success: true,
      brands: counts.map((item) => ({ name: item._id, count: item.count })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;

    const page = parseInteger(req.query.page, 'page', 1, 1000) || 1;
    const limit = parseInteger(req.query.limit, 'limit', 1, 50) || 12;
    const minPrice = parseNumber(req.query.minPrice, 'minimum price', 0);
    const maxPrice = parseNumber(req.query.maxPrice, 'maximum price', 0);
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new Error('Minimum price cannot exceed maximum price');
    }
    const rating = parseNumber(req.query.rating, 'rating', 0, 5);
    const discount = parseNumber(req.query.discount, 'discount', 0, 100);
    const inStock = req.query.inStock;
    if (inStock !== undefined && !['true', 'false'].includes(inStock)) throw new Error('Invalid stock availability');

    const filter = {};
    filter.active = true;
    filter.approved = true;
    if (inStock === undefined) filter.inStock = true;
    const q = String(req.query.q || '').trim();
    if (q) {
      if (q.length > 100) throw new Error('Search term is too long');
      filter.$text = { $search: q };
    }
    if (req.query.category) {
      const categories = String(req.query.category).split(',').filter(Boolean).slice(0, 30);
      if (categories.length) filter.category = { $in: categories };
    }
    if (req.query.subcategory) filter.subcategory = String(req.query.subcategory);
    if (req.query.brand) {
      const brands = String(req.query.brand).split(',').filter(Boolean).slice(0, 20);
      if (brands.length) filter.brand = { $in: brands };
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }
    if (rating !== undefined) filter.rating = { $gte: rating };
    if (discount !== undefined) filter.discount = { $gte: discount };
    if (inStock !== undefined) filter.inStock = inStock === 'true';
    if (req.query.new === 'true') filter.isNew = true;
    if (req.query.bestSeller === 'true') filter.isBestSeller = true;
    if (req.query.trending === 'true') filter.isTrending = true;
    if (req.query.fastDelivery === 'true') filter.fastDelivery = true;
    if (req.query.freeDelivery === 'true') filter.freeDelivery = true;
    if (req.query.seller) filter.sellerName = String(req.query.seller);
    if (req.query.condition) filter.condition = { $in: String(req.query.condition).split(',').filter(Boolean).slice(0, 10) };
    if (req.query.sellerType) filter.sellerType = { $in: String(req.query.sellerType).split(',').filter(Boolean).slice(0, 10) };
    if (req.query.pickupAvailable === 'true') filter.pickupAvailable = true;
    if (req.query.codAvailable === 'true') filter.codAvailable = true;
    if (req.query.sameDayDelivery === 'true') filter.sameDayDelivery = true;
    if (req.query.nextDayDelivery === 'true') filter.nextDayDelivery = true;
    if (req.query.warrantyAvailable === 'true') filter.warrantyAvailable = true;
    if (req.query.returnAvailable === 'true') filter.returnAvailable = true;
    if (req.query.featured === 'true') filter.featured = true;
    if (req.query.collection === 'bestsellers') filter.isBestSeller = true;
    if (req.query.collection === 'trending') filter.isTrending = true;
    if (req.query.collection === 'new-arrivals') filter.isNew = true;
    if (req.query.collection === 'budget') filter.price = { ...(filter.price || {}), $lte: 5000 };
    if (req.query.collection === 'premium') filter.price = { ...(filter.price || {}), $gte: 20000 };
    if (req.query.collection === 'discount') filter.discount = { $gte: 30 };

    const sortOptions = {
      popularity: { reviews: -1, rating: -1 },
      relevance: { rating: -1, reviews: -1 },
      priceAsc: { price: 1 },
      priceDesc: { price: -1 },
      new: { createdAt: -1 },
      rating: { rating: -1, reviews: -1 },
      discount: { discount: -1, rating: -1 },
      views: { views: -1, rating: -1, reviews: -1 },
    };
    const sort = sortOptions[req.query.sort] || sortOptions.popularity;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    if (error.message.startsWith('Invalid') || error.message.startsWith('Minimum') || error.message.startsWith('Search')) {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
    next(error);
  }
});

router.get('/products/search', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    req.query.q = req.query.q || '';
    const q = String(req.query.q).trim();
    if (!q) return res.json({ success: true, products: [], pagination: { page: 1, limit: 12, total: 0, pages: 0 } });
    if (q.length > 100) return res.status(400).json({ success: false, message: 'Search term is too long' });
    const page = parseInteger(req.query.page, 'page', 1, 1000) || 1;
    const limit = parseInteger(req.query.limit, 'limit', 1, 50) || 12;
    const filter = { $text: { $search: q }, active: true, approved: true };
    const [products, total] = await Promise.all([
      Product.find(filter).sort({ rating: -1, reviews: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

router.get('/products/category/:slug', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const Category = require('../models/Category');
    const category = await Category.findOne({ slug: String(req.params.slug).toLowerCase() }).lean();
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    const page = parseInteger(req.query.page, 'page', 1, 1000) || 1;
    const limit = parseInteger(req.query.limit, 'limit', 1, 50) || 12;
    const filter = { category: category.name, active: true, approved: true };
    if (req.query.inStock === undefined) filter.inStock = true;
    if (req.query.subcategory) filter.subcategory = String(req.query.subcategory);
    if (req.query.brand) filter.brand = { $in: String(req.query.brand).split(',').filter(Boolean).slice(0, 20) };
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
    }
    if (req.query.rating) filter.rating = { $gte: Number(req.query.rating) };
    if (req.query.discount) filter.discount = { $gte: Number(req.query.discount) };
    if (req.query.inStock === 'true') filter.inStock = true;
    if (req.query.inStock === 'false') filter.inStock = false;
    const sortOptions = {
      popularity: { reviews: -1, rating: -1 },
      priceAsc: { price: 1 },
      priceDesc: { price: -1 },
      new: { createdAt: -1 },
      rating: { rating: -1, reviews: -1 },
      discount: { discount: -1, rating: -1 },
      views: { views: -1, rating: -1 },
    };
    const sort = sortOptions[req.query.sort] || sortOptions.popularity;
    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, category, products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

router.get('/products/collections/:collection', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const collection = String(req.params.collection).toLowerCase();
    const page = parseInteger(req.query.page, 'page', 1, 1000) || 1;
    const limit = parseInteger(req.query.limit, 'limit', 1, 50) || 12;
    let filter = { active: true, approved: true };
    let sort = { rating: -1, reviews: -1 };
    if (req.query.category) {
      const Category = require('../models/Category');
      const category = await Category.findOne({ $or: [{ slug: String(req.query.category).toLowerCase() }, { name: String(req.query.category) }] }).lean();
      if (category) filter.category = category.name;
    }
    if (collection === 'bestsellers') filter.isBestSeller = true;
    if (collection === 'trending') filter.isTrending = true;
    if (collection === 'new-arrivals') filter.isNew = true;
    if (collection === 'budget') filter.price = { $lte: 5000 };
    if (collection === 'premium') filter.price = { $gte: 20000 };
    if (collection === 'discount') sort = { discount: -1, rating: -1 };
    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, collection, products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    next(error);
  }
});

router.get('/products/:id', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const product = await Product.findById(id).lean();
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    const related = await Product.find({
      _id: { $ne: product._id },
      $or: [{ category: product.category }, { brand: product.brand }],
    }).sort({ rating: -1 }).limit(6).lean();
    res.json({ success: true, product, related });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
