const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  subtitle: { type: String, default: '', trim: true, maxlength: 300 },
  image: { type: String, required: true, trim: true },
  categorySlug: { type: String, default: '', trim: true, lowercase: true },
  linkUrl: { type: String, default: '', trim: true },
  active: { type: Boolean, default: true, index: true },
  sortOrder: { type: Number, default: 0, index: true },
}, { timestamps: true });

bannerSchema.index({ active: 1, sortOrder: 1 });

module.exports = mongoose.model('Banner', bannerSchema);
