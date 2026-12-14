const express = require('express');
const mongoose = require('mongoose');
const Banner = require('../models/Banner');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/banners', async (req, res, next) => {
  try {
    const banners = await Banner.find({ active: true }).sort({ sortOrder: 1, createdAt: -1 }).lean();
    res.json({ success: true, banners });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/banners', protect, authorize('administrator'), async (req, res, next) => {
  try {
    const banners = await Banner.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
    res.json({ success: true, banners });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/banners', protect, authorize('administrator'), async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const image = String(req.body.image || '').trim();
    if (!title || !image) return res.status(400).json({ success: false, message: 'Banner title and image are required' });
    const banner = await Banner.create({
      title,
      subtitle: String(req.body.subtitle || '').trim().slice(0, 300),
      image,
      categorySlug: String(req.body.categorySlug || '').trim().toLowerCase(),
      linkUrl: String(req.body.linkUrl || '').trim(),
      active: req.body.active !== false,
      sortOrder: Number.isFinite(Number(req.body.sortOrder)) ? Number(req.body.sortOrder) : 0,
    });
    res.status(201).json({ success: true, banner });
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/banners/:id', protect, authorize('administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Banner not found' });
    const allowed = ['title', 'subtitle', 'image', 'categorySlug', 'linkUrl', 'active', 'sortOrder'];
    const update = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    });
    if (typeof update.categorySlug === 'string') update.categorySlug = update.categorySlug.toLowerCase();
    const banner = await Banner.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!banner) return res.status(404).json({ success: false, message: 'Banner not found' });
    res.json({ success: true, banner });
  } catch (error) {
    next(error);
  }
});

router.delete('/admin/banners/:id', protect, authorize('administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Banner not found' });
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Banner not found' });
    res.json({ success: true, message: 'Banner deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
