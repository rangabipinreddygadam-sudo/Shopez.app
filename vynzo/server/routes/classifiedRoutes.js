const express = require('express');
const mongoose = require('mongoose');
const ClassifiedListing = require('../models/ClassifiedListing');
const Inquiry = require('../models/Inquiry');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/classifieds/categories', (req, res) => {
  res.json({
    success: true,
    categories: [
      'Used Vehicles', 'Mobiles & Electronics', 'Furniture', 'Home Appliances',
      'Property', 'Fashion', 'Sports', 'Books', 'Toys & Baby',
      'Automotive Accessories', 'Local Services', 'Other',
    ],
  });
});

router.get('/classifieds', async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ success: false, message: 'Marketplace database is unavailable' });
    const page = Math.max(1, Math.min(1000, Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 12));
    const filter = { status: 'active' };
    const q = String(req.query.q || '').trim();
    if (q) filter.$text = { $search: q.slice(0, 100) };
    if (req.query.category) filter.category = { $in: String(req.query.category).split(',').filter(Boolean).slice(0, 20) };
    if (req.query.condition) filter.condition = { $in: String(req.query.condition).split(',').filter(Boolean).slice(0, 10) };
    if (req.query.sellerType) filter.sellerType = String(req.query.sellerType);
    if (req.query.state) filter.state = String(req.query.state);
    if (req.query.district) filter.district = String(req.query.district);
    if (req.query.city) filter.city = String(req.query.city);
    if (req.query.pincode) {
      if (!/^[1-9][0-9]{5}$/.test(req.query.pincode)) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit PIN code' });
      filter.pincode = req.query.pincode;
    }
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      filter.price = {};
      if (req.query.minPrice !== undefined) filter.price.$gte = Math.max(0, Number(req.query.minPrice));
      if (req.query.maxPrice !== undefined) filter.price.$lte = Math.max(0, Number(req.query.maxPrice));
    }
    if (req.query.negotiable === 'true') filter.negotiable = true;
    if (req.query.featured === 'true') filter.featured = true;
    if (req.query.new === 'true') filter.condition = 'Brand New';

    const sortOptions = {
      newest: { createdAt: -1 },
      priceAsc: { price: 1 },
      priceDesc: { price: -1 },
      popular: { views: -1, createdAt: -1 },
      relevance: { createdAt: -1 },
    };
    const sort = sortOptions[req.query.sort] || sortOptions.newest;
    const [listings, total] = await Promise.all([
      ClassifiedListing.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)
        .populate('seller', 'name isActive').lean(),
      ClassifiedListing.countDocuments(filter),
    ]);
    res.json({
      success: true,
      listings: listings.map((listing) => ({
        ...listing,
        seller: listing.seller ? {
          id: listing.seller._id,
          name: listing.seller.name,
          verified: listing.sellerType === 'Verified Business',
        } : null,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/classifieds/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await ClassifiedListing.findOneAndUpdate(
      { _id: req.params.id, status: 'active' },
      { $inc: { views: 1 } },
      { new: true },
    ).populate('seller', 'name').lean();
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

router.post('/classifieds', protect, async (req, res, next) => {
  try {
    const required = ['title', 'description', 'category', 'price', 'condition', 'state', 'district', 'city', 'pincode'];
    if (required.some((key) => req.body[key] === undefined || String(req.body[key]).trim() === '')) {
      return res.status(400).json({ success: false, message: 'Complete all required listing details' });
    }
    if (!/^[1-9][0-9]{5}$/.test(String(req.body.pincode))) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit PIN code' });
    const price = Number(req.body.price);
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ success: false, message: 'Enter a valid asking price' });
    const listing = await ClassifiedListing.create({
      title: String(req.body.title).trim().slice(0, 140),
      description: String(req.body.description).trim().slice(0, 5000),
      category: String(req.body.category).trim(),
      subcategory: String(req.body.subcategory || '').trim(),
      price,
      negotiable: req.body.negotiable === true,
      condition: req.body.condition,
      sellerType: req.body.sellerType === 'Verified Business' ? 'Verified Business' : 'Individual',
      images: Array.isArray(req.body.images) ? req.body.images.filter((item) => typeof item === 'string').slice(0, 10) : [],
      state: String(req.body.state).trim(),
      district: String(req.body.district).trim(),
      city: String(req.body.city).trim(),
      pincode: String(req.body.pincode).trim(),
      approximateLocation: String(req.body.approximateLocation || '').trim().slice(0, 200),
      latitude: Number.isFinite(Number(req.body.latitude)) ? Number(req.body.latitude) : undefined,
      longitude: Number.isFinite(Number(req.body.longitude)) ? Number(req.body.longitude) : undefined,
      contactPreference: req.body.contactPreference === 'Phone' ? 'Phone' : 'Chat',
      seller: req.user._id,
      status: 'pending',
      expiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    });
    res.status(201).json({ success: true, listing, message: 'Listing submitted for approval' });
  } catch (error) {
    next(error);
  }
});

router.get('/classifieds/mine/listings', protect, async (req, res, next) => {
  try {
    const listings = await ClassifiedListing.find({ seller: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, listings });
  } catch (error) {
    next(error);
  }
});

router.patch('/classifieds/:id/status', protect, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await ClassifiedListing.findOne({ _id: req.params.id, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (!['sold', 'active', 'expired'].includes(req.body.status)) return res.status(400).json({ success: false, message: 'Invalid listing status' });
    listing.status = req.body.status;
    await listing.save();
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

router.delete('/classifieds/:id', protect, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await ClassifiedListing.findOneAndDelete({ _id: req.params.id, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    res.json({ success: true, message: 'Listing deleted' });
  } catch (error) {
    next(error);
  }
});

router.post('/classifieds/:id/inquiry', protect, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await ClassifiedListing.findOne({ _id: req.params.id, status: 'active' });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (String(listing.seller) === String(req.user._id)) return res.status(400).json({ success: false, message: 'You cannot contact yourself' });
    const message = String(req.body.message || '').trim();
    if (message.length < 2) return res.status(400).json({ success: false, message: 'Enter an inquiry message' });
    const inquiry = await Inquiry.create({
      listing: listing._id,
      seller: listing.seller,
      buyer: req.user._id,
      message: message.slice(0, 2000),
    });
    res.status(201).json({ success: true, inquiry: { id: inquiry._id, listing: listing._id, message: inquiry.message } });
  } catch (error) {
    next(error);
  }
});

router.get('/classifieds/inquiries/seller', protect, async (req, res, next) => {
  try {
    const inquiries = await Inquiry.find({ seller: req.user._id }).sort({ createdAt: -1 })
      .populate('listing', 'title images price city state')
      .populate('buyer', 'name').lean();
    res.json({ success: true, inquiries });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/classifieds', protect, authorize('administrator'), async (req, res, next) => {
  try {
    const listings = await ClassifiedListing.find().sort({ createdAt: -1 }).populate('seller', 'name email').lean();
    res.json({ success: true, listings });
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/classifieds/:id/status', protect, authorize('administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (!['pending', 'active', 'rejected', 'sold', 'expired'].includes(req.body.status)) return res.status(400).json({ success: false, message: 'Invalid status' });
    const listing = await ClassifiedListing.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, rejectionReason: String(req.body.rejectionReason || '').trim().slice(0, 500) },
      { new: true },
    );
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    res.json({ success: true, listing });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
