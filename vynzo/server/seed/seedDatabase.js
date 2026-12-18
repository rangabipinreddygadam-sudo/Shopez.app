require('dotenv').config({ path: '.env' });
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');
const Notification = require('../models/Notification');
const DeliveryRule = require('../models/DeliveryRule');
const ClassifiedListing = require('../models/ClassifiedListing');
const Banner = require('../models/Banner');
const Brand = require('../models/Brand');
const products = require('./products.seed');
const syncProducts = require('./syncProducts');

async function seedDatabase() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/vynzo');
  await Category.deleteMany({});
  await DeliveryRule.deleteMany({});
  await ClassifiedListing.deleteMany({});
  await Banner.deleteMany({});
  await Brand.deleteMany({});

  await syncProducts();
  const brands = [...new Set(products.map((product) => product.brand))];
  await Brand.insertMany(brands.map((name, index) => ({
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    active: true,
    sortOrder: index,
  })));

  const categoryMap = new Map();
  products.forEach((product) => {
    if (!categoryMap.has(product.category)) categoryMap.set(product.category, new Set());
    categoryMap.get(product.category).add(product.subcategory);
  });

  await Category.insertMany([...categoryMap].map(([name, subcategories]) => ({
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    subcategories: [...subcategories],
    description: `${name} products selected for everyday Indian shopping.`,
    bannerImage: products.find((product) => product.category === name)?.image || '',
    sortOrder: [...categoryMap.keys()].indexOf(name),
  })));
  await Category.updateOne({ slug: 'automotive-accessories' }, {
    $set: {
      subcategories: ['Two Wheelers', 'Helmets', 'Dashcams', 'Engine Oils', 'Cleaners', 'Vehicle Covers', 'Vehicle Lights', 'Tyre Pumps', 'Media Players', 'Batteries', 'Car Accessories', 'Bike Accessories'],
      description: 'Accessories and essentials for cars and bikes, with dependable brands and offers.',
      bannerImage: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1400&q=88',
      sortOrder: 11,
    },
  });
  await Banner.insertMany([
    { title: 'Deals on Car Accessories', subtitle: 'Upgrade every drive', image: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1400&q=88', categorySlug: 'automotive-accessories', active: true, sortOrder: 1 },
    { title: 'New electronics every day', subtitle: 'Smart deals on mobiles and gadgets', image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1400&q=88', categorySlug: 'mobiles-electronics', active: true, sortOrder: 2 },
    { title: 'Fashion at everyday prices', subtitle: 'Fresh styles for every occasion', image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1400&q=88', categorySlug: 'fashion-men', active: true, sortOrder: 3 },
  ]);
  await DeliveryRule.insertMany([
    { serviceable: true, codAvailable: true, standardCharge: 79, expressCharge: 149, freeDeliveryThreshold: 499, standardDays: 5, expressDays: 2 },
    { state: 'Telangana', serviceable: true, codAvailable: true, standardCharge: 79, expressCharge: 149, freeDeliveryThreshold: 499, standardDays: 4, expressDays: 2 },
    { state: 'Karnataka', serviceable: true, codAvailable: true, standardCharge: 79, expressCharge: 149, freeDeliveryThreshold: 499, standardDays: 5, expressDays: 2 },
    { state: 'Maharashtra', serviceable: true, codAvailable: true, standardCharge: 79, expressCharge: 149, freeDeliveryThreshold: 499, standardDays: 5, expressDays: 2 },
    { state: 'Delhi', serviceable: true, codAvailable: true, standardCharge: 79, expressCharge: 149, freeDeliveryThreshold: 499, standardDays: 4, expressDays: 1 },
    { state: 'Tamil Nadu', serviceable: true, codAvailable: true, standardCharge: 79, expressCharge: 149, freeDeliveryThreshold: 499, standardDays: 5, expressDays: 2 },
    { state: 'West Bengal', serviceable: true, codAvailable: true, standardCharge: 79, expressCharge: 149, freeDeliveryThreshold: 499, standardDays: 6, expressDays: 3 },
  ]);

  const developmentUsers = [
    { name: 'VYNZO Customer', email: 'customer@vynzo.test', password: 'Customer123!', role: 'customer', phone: '9876543210' },
    { name: 'VYNZO Seller', email: 'seller@vynzo.test', password: 'Seller123!', role: 'seller', phone: '9876543211' },
    { name: 'VYNZO Administrator', email: 'admin@vynzo.test', password: 'Admin123!', role: 'administrator', phone: '9876543212' },
    { name: 'VYNZO Delivery Partner', email: 'delivery@vynzo.test', password: 'Delivery123!', role: 'delivery_partner', phone: '9876543213' },
  ];

  for (const account of developmentUsers) {
    const existing = await User.findOne({ email: account.email });
    if (!existing) await User.create(account);
  }

  const customer = await User.findOne({ email: 'customer@vynzo.test' });
  if (customer) {
    const classifiedSeed = [
      ['Used iPhone 13 - Excellent condition','Mobiles & Electronics','Like New',42999,'Hyderabad','Telangana','Hyderabad','500001'],
      ['Royal Enfield Classic 350','Used Vehicles','Good',145000,'Bengaluru','Karnataka','Bengaluru','560001'],
      ['Solid wood dining table','Furniture','Good',18000,'Pune','Maharashtra','Pune','411001'],
      ['Samsung semi-automatic washing machine','Home Appliances','Good',9500,'Chennai','Tamil Nadu','Chennai','600001'],
      ['Dell laptop i5 11th gen','Mobiles & Electronics','Refurbished',32000,'New Delhi','Delhi','New Delhi','110001'],
      ['2BHK apartment for rent','Property','Good',28000,'Hyderabad','Telangana','Secunderabad','500003'],
      ['LEGO creative building set','Toys & Baby','Like New',3200,'Kolkata','West Bengal','Kolkata','700001'],
      ['Road bicycle with disc brakes','Sports','Good',22000,'Ahmedabad','Gujarat','Ahmedabad','380001'],
    ];
    await ClassifiedListing.insertMany(classifiedSeed.map(([title, category, condition, price, city, state, district, pincode], index) => ({
      title,
      description: `A well-maintained ${title.toLowerCase()} available for local pickup and secure VYNZO chat.`,
      category,
      price,
      negotiable: index % 2 === 0,
      condition,
      sellerType: index % 4 === 0 ? 'Verified Business' : 'Individual',
      images: ['https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=700&q=88'],
      state,
      district,
      city,
      pincode,
      approximateLocation: `${city} area`,
      seller: customer._id,
      status: 'active',
      views: 25 + index * 18,
      featured: index < 3,
      expiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    })));
  }
  if (customer) {
    await Notification.updateOne(
      { user: customer._id, title: 'Welcome to VYNZO' },
      {
        user: customer._id,
        title: 'Welcome to VYNZO',
        message: 'Your account is ready. Explore products, addresses and order tracking.',
        type: 'account',
      },
      { upsert: true },
    );
  }

  console.log(`Seeded ${products.length} products, ${categoryMap.size} categories, 8 classifieds and ${developmentUsers.length} development accounts`);
  await mongoose.disconnect();
}

seedDatabase().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
