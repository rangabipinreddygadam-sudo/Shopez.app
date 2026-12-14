const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    subcategory: { type: String, default: '', trim: true },
    slug: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews: { type: Number, default: 0, min: 0 },
    delivery: { type: String, default: 'Standard delivery' },
    image: { type: String, required: true },
    images: [{ type: String }],
    inStock: { type: Boolean, default: true },
    stockQuantity: { type: Number, default: 50, min: 0 },
    sellerName: { type: String, default: 'VYNZO Seller', trim: true },
    description: { type: String, default: '' },
    specifications: { type: Map, of: String, default: {} },
    colors: [{ type: String }],
    sizes: [{ type: String }],
    badges: [{ type: String, enum: ['Best Seller', 'Trending', 'New Arrival', 'Limited Offer'] }],
    isNew: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    isTrending: { type: Boolean, default: false, index: true },
    isLimitedOffer: { type: Boolean, default: false, index: true },
    fastDelivery: { type: Boolean, default: false, index: true },
    freeDelivery: { type: Boolean, default: false, index: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    condition: { type: String, enum: ['Brand New', 'Like New', 'Good', 'Fair', 'Refurbished'], default: 'Brand New' },
    sellerType: { type: String, enum: ['Individual Seller', 'Verified Business', 'Official Brand Store', 'VYNZO Marketplace Seller'], default: 'VYNZO Marketplace Seller' },
    pickupAvailable: { type: Boolean, default: false },
    codAvailable: { type: Boolean, default: true },
    sameDayDelivery: { type: Boolean, default: false },
    nextDayDelivery: { type: Boolean, default: false },
    warrantyAvailable: { type: Boolean, default: false },
    returnAvailable: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    active: { type: Boolean, default: true, index: true },
    approved: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, suppressReservedKeysWarning: true },
);

productSchema.index({ title: 'text', brand: 'text', category: 'text', subcategory: 'text' });
productSchema.index({ category: 1, brand: 1, price: 1, rating: -1, discount: -1 });

module.exports = mongoose.model('Product', productSchema);
