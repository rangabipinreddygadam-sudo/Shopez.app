const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema(
  {
    ownerKey: { type: String, required: true, unique: true, index: true, maxlength: 128 },
    products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true },
);

module.exports = mongoose.model('Wishlist', wishlistSchema);
