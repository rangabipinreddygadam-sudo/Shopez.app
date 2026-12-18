require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('../models/Category');
const DeliveryRule = require('../models/DeliveryRule');
const syncProducts = require('./syncProducts');
const products = require('./products.seed');

const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function refreshCatalogue() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/vynzo');
  await syncProducts();
  for (const product of products) {
    await Category.updateOne(
      { slug: slugify(product.category), bannerImage: { $in: ['', null] } },
      { $set: { bannerImage: product.image } },
    );
  }
  await DeliveryRule.updateOne(
    { pincode: { $exists: false }, district: { $exists: false }, state: { $exists: false } },
    {
      $set: {
        serviceable: true,
        codAvailable: true,
        standardCharge: 79,
        expressCharge: 149,
        freeDeliveryThreshold: 499,
        standardDays: 5,
        expressDays: 2,
      },
    },
    { upsert: true, runValidators: true },
  );
  console.log(`Refreshed ${products.length} catalogue products, category images, and delivery coverage`);
  await mongoose.disconnect();
}

refreshCatalogue().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
