const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassifiedListing', required: true, index: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  readBySeller: { type: Boolean, default: false },
}, { timestamps: true });

inquirySchema.index({ listing: 1, buyer: 1, createdAt: -1 });

module.exports = mongoose.model('Inquiry', inquirySchema);
