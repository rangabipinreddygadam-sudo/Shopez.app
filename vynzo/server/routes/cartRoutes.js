const express = require('express');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const jwt = require('jsonwebtoken');

const router = express.Router();

const ownerKey = (req, res) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
      return `user_${payload.sub}`;
    } catch {
      res.status(401).json({ success: false, message: 'Invalid session' });
      return null;
    }
  }
  const value = String(req.headers['x-vynzo-owner'] || '').trim();
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(value)) {
    res.status(400).json({ success: false, message: 'A valid VYNZO owner key is required' });
    return null;
  }
  return value;
};

const requireDatabase = (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ success: false, message: 'Store database is unavailable' });
    return false;
  }
  return true;
};

const formatCart = async (cart) => {
  if (!cart) return { items: [], subtotal: 0, delivery: 0, total: 0 };
  const ids = cart.items.map((item) => item.product);
  const products = await Product.find({ _id: { $in: ids } }).lean();
  const productMap = new Map(products.map((product) => [String(product._id), product]));
  const items = cart.items
    .filter((item) => productMap.has(String(item.product)))
    .map((item) => ({
      ...item,
      product: productMap.get(String(item.product)),
    }));
  const activeItems = items.filter((item) => !item.saveForLater);
  const subtotal = activeItems.reduce((sum, item) => {
    const price = Number(item.product.price) || 0;
    return sum + price * item.quantity;
  }, 0);
  const delivery = activeItems.length === 0 || subtotal >= 499 ? 0 : 79;
  return { items, subtotal, delivery, total: subtotal + delivery };
};

router.get('/cart', async (req, res, next) => {
  try {
    if (!requireDatabase(req, res)) return;
    const key = ownerKey(req, res);
    if (!key) return;
    const cart = await Cart.findOne({ ownerKey: key }).lean();
    res.json({ success: true, cart: await formatCart(cart) });
  } catch (error) {
    next(error);
  }
});

router.post('/cart/items', async (req, res, next) => {
  try {
    if (!requireDatabase(req, res)) return;
    const key = ownerKey(req, res);
    if (!key) return;
    const productId = String(req.body.productId || '');
    const quantity = Number(req.body.quantity || 1);
    if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ success: false, message: 'Valid productId is required' });
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return res.status(400).json({ success: false, message: 'Quantity must be between 1 and 99' });

    const product = await Product.findById(productId).lean();
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    if (!product.inStock || product.stockQuantity < quantity) return res.status(409).json({ success: false, message: 'Requested quantity is unavailable' });

    let cart = await Cart.findOne({ ownerKey: key });
    if (!cart) cart = new Cart({ ownerKey: key, items: [] });
    const existing = cart.items.find((item) => String(item.product) === productId);
    if (existing) {
      const nextQuantity = existing.quantity + quantity;
      if (nextQuantity > product.stockQuantity) return res.status(409).json({ success: false, message: 'Stock limit reached' });
      existing.quantity = nextQuantity;
      existing.saveForLater = false;
    } else {
      cart.items.push({ product: productId, quantity, saveForLater: false });
    }
    await cart.save();
    res.json({ success: true, cart: await formatCart(cart) });
  } catch (error) {
    next(error);
  }
});

router.patch('/cart/items/:productId', async (req, res, next) => {
  try {
    if (!requireDatabase(req, res)) return;
    const key = ownerKey(req, res);
    if (!key) return;
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ success: false, message: 'Valid productId is required' });
    const quantity = req.body.quantity === undefined ? undefined : Number(req.body.quantity);
    if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)) {
      return res.status(400).json({ success: false, message: 'Quantity must be between 1 and 99' });
    }
    if (req.body.saveForLater !== undefined && typeof req.body.saveForLater !== 'boolean') {
      return res.status(400).json({ success: false, message: 'saveForLater must be a boolean' });
    }

    const cart = await Cart.findOne({ ownerKey: key });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    const item = cart.items.find((entry) => String(entry.product) === productId);
    if (!item) return res.status(404).json({ success: false, message: 'Cart item not found' });

    if (quantity !== undefined) {
      const product = await Product.findById(productId).lean();
      if (!product || !product.inStock || product.stockQuantity < quantity) return res.status(409).json({ success: false, message: 'Requested quantity is unavailable' });
      item.quantity = quantity;
    }
    if (req.body.saveForLater !== undefined) item.saveForLater = req.body.saveForLater;
    await cart.save();
    res.json({ success: true, cart: await formatCart(cart) });
  } catch (error) {
    next(error);
  }
});

router.delete('/cart/items/:productId', async (req, res, next) => {
  try {
    if (!requireDatabase(req, res)) return;
    const key = ownerKey(req, res);
    if (!key) return;
    const cart = await Cart.findOne({ ownerKey: key });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    cart.items = cart.items.filter((item) => String(item.product) !== req.params.productId);
    await cart.save();
    res.json({ success: true, cart: await formatCart(cart) });
  } catch (error) {
    next(error);
  }
});

router.get('/wishlist', async (req, res, next) => {
  try {
    if (!requireDatabase(req, res)) return;
    const key = ownerKey(req, res);
    if (!key) return;
    const wishlist = await Wishlist.findOne({ ownerKey: key }).populate('products').lean();
    res.json({ success: true, products: wishlist?.products || [] });
  } catch (error) {
    next(error);
  }
});

router.post('/wishlist/items', async (req, res, next) => {
  try {
    if (!requireDatabase(req, res)) return;
    const key = ownerKey(req, res);
    if (!key) return;
    const productId = String(req.body.productId || '');
    if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ success: false, message: 'Valid productId is required' });
    if (!await Product.exists({ _id: productId })) return res.status(404).json({ success: false, message: 'Product not found' });
    let wishlist = await Wishlist.findOne({ ownerKey: key });
    if (!wishlist) wishlist = new Wishlist({ ownerKey: key, products: [] });
    const exists = wishlist.products.some((id) => String(id) === productId);
    if (exists) wishlist.products = wishlist.products.filter((id) => String(id) !== productId);
    else wishlist.products.push(productId);
    await wishlist.save();
    await wishlist.populate('products');
    res.json({ success: true, products: wishlist.products });
  } catch (error) {
    next(error);
  }
});

router.delete('/wishlist/items/:productId', async (req, res, next) => {
  try {
    if (!requireDatabase(req, res)) return;
    const key = ownerKey(req, res);
    if (!key) return;
    const wishlist = await Wishlist.findOne({ ownerKey: key });
    if (!wishlist) return res.json({ success: true, products: [] });
    wishlist.products = wishlist.products.filter((id) => String(id) !== req.params.productId);
    await wishlist.save();
    await wishlist.populate('products');
    res.json({ success: true, products: wishlist.products });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
