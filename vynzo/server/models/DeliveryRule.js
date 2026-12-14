const mongoose = require('mongoose');

const deliveryRuleSchema = new mongoose.Schema({
  pincode: { type: String, sparse: true, trim: true, index: true },
  district: { type: String, sparse: true, trim: true, index: true },
  state: { type: String, sparse: true, trim: true, index: true },
  serviceable: { type: Boolean, default: true },
  codAvailable: { type: Boolean, default: true },
  standardCharge: { type: Number, default: 79, min: 0 },
  expressCharge: { type: Number, default: 149, min: 0 },
  freeDeliveryThreshold: { type: Number, default: 499, min: 0 },
  standardDays: { type: Number, default: 5, min: 1 },
  expressDays: { type: Number, default: 2, min: 1 },
}, { timestamps: true });

deliveryRuleSchema.index({ pincode: 1, district: 1, state: 1 });

module.exports = mongoose.model('DeliveryRule', deliveryRuleSchema);
