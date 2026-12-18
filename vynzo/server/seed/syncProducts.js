const Product = require('../models/Product');
const products = require('./products.seed');

async function syncProducts() {
  for (const { legacyTitle, legacyAliases, ...seedProduct } of products) {
    const product = {
      ...seedProduct,
      stockQuantity: seedProduct.inStock ? 25 : 0,
      sellerName: 'VYNZO Marketplace',
    };
    const slugMatch = await Product.findOne({ slug: product.slug })
      .select('_id')
      .lean();
    const legacyTitles = [legacyTitle, ...(legacyAliases || [])].filter(Boolean);
    const legacyMatch = legacyTitles.length ? await Product.findOne({
        title: { $in: legacyTitles },
        sellerName: 'VYNZO Marketplace',
        sellerId: null,
      }).select('_id').lean() : null;
    const existing = slugMatch || legacyMatch;

    if (existing) {
      await Product.updateOne({ _id: existing._id }, { $set: product }, { runValidators: true });
      if (slugMatch && legacyMatch && String(slugMatch._id) !== String(legacyMatch._id)) {
        await Product.updateOne(
          { _id: legacyMatch._id },
          { $set: { active: false, approved: false } },
        );
      }
    } else {
      await Product.updateOne({ slug: product.slug }, { $set: product }, { upsert: true, runValidators: true });
    }
  }
}

module.exports = syncProducts;
