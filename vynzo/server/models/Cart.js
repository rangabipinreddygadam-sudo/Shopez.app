const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, max: 99 },
    saveForLater: { type: Boolean, default: false },
  },
  { _id: false },
);

const cartSchema = new mongoose.Schema(
  {
    ownerKey: { type: String, required: true, unique: true, index: true, maxlength: 128 },
    items: [cartItemSchema],
  },
  { timestamps: true },
);

module.exports = mongoose.model('Cart', cartSchema);
