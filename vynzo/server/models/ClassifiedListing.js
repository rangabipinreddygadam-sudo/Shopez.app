const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, required: true, trim: true, index: true },
  subcategory: { type: String, default: '', trim: true },
  price: { type: Number, required: true, min: 0, index: true },
  negotiable: { type: Boolean, default: true },
  condition: { type: String, enum: ['Brand New', 'Like New', 'Good', 'Fair', 'Refurbished'], required: true, index: true },
  sellerType: { type: String, enum: ['Individual', 'Verified Business'], default: 'Individual', index: true },
  images: [{ type: String }],
  state: { type: String, required: true, trim: true, index: true },
  district: { type: String, required: true, trim: true, index: true },
  city: { type: String, required: true, trim: true, index: true },
  pincode: { type: String, required: true, match: /^[1-9][0-9]{5}$/ },
  approximateLocation: { type: String, default: '', trim: true },
  latitude: { type: Number },
  longitude: { type: Number },
  contactPreference: { type: String, enum: ['Chat', 'Phone'], default: 'Chat' },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['pending', 'active', 'rejected', 'sold', 'expired'], default: 'pending', index: true },
  rejectionReason: { type: String, default: '', trim: true },
  views: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  expiresAt: { type: Date },
}, { timestamps: true });

listingSchema.index({ title: 'text', description: 'text', category: 'text', city: 'text', district: 'text' });
listingSchema.index({ status: 1, category: 1, price: 1, createdAt: -1 });

module.exports = mongoose.model('ClassifiedListing', listingSchema);
