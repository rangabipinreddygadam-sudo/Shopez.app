const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Razorpay = require('razorpay');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const PincodeCache = require('../models/PincodeCache');
const DeliveryRule = require('../models/DeliveryRule');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

const getOwnerKey = (req) => `user_${req.user._id}`;

const checkDeliveryServiceability = async (pincode, subtotal) => {
  if (!/^[1-9][0-9]{5}$/.test(String(pincode))) throw new Error('Enter a valid 6-digit Indian PIN code');
  let cached = await PincodeCache.findOne({ pincode, expiresAt: { $gt: new Date() } }).lean();
  if (!cached) {
    try {
      const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      const postalData = response.ok ? await response.json() : null;
      if (postalData?.[0]?.Status === 'Success' && postalData[0].PostOffice?.length) {
        const postOffices = postalData[0].PostOffice.map((office) => ({
          name: office.Name,
          branchType: office.BranchType,
          deliveryStatus: office.DeliveryStatus,
          district: office.District,
          division: office.Division,
          region: office.Region,
          state: office.State,
          country: office.Country || 'India',
        }));
        cached = await PincodeCache.findOneAndUpdate(
          { pincode },
          { pincode, postOffices, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
          { upsert: true, new: true },
        );
        cached = cached.toObject ? cached.toObject() : cached;
      }
    } catch {
      throw new Error('Delivery location could not be verified');
    }
  }
  if (!cached?.postOffices?.length) throw new Error('PIN code could not be verified');
  const office = cached.postOffices[0];
  const rule = await DeliveryRule.findOne({
    $or: [{ pincode }, { district: office.district, state: office.state }, { state: office.state }],
  }).sort({ pincode: -1, district: -1, state: -1 }).lean();
  if (!rule?.serviceable) throw new Error('VYNZO does not currently deliver to this PIN code');
  return {
    rule,
    standardCharge: subtotal >= rule.freeDeliveryThreshold ? 0 : rule.standardCharge,
  };
};

const calculateCart = async (req) => {
  const cart = await Cart.findOne({ ownerKey: getOwnerKey(req) }).lean();
  if (!cart || cart.items.length === 0) throw new Error('Your cart is empty');
  const active = cart.items.filter((item) => !item.saveForLater);
  if (active.length === 0) throw new Error('Your cart is empty');
  const ids = active.map((item) => item.product);
  const products = await Product.find({ _id: { $in: ids } }).lean();
  const map = new Map(products.map((product) => [String(product._id), product]));
  let subtotal = 0;
  const items = [];
  for (const entry of active) {
    const product = map.get(String(entry.product));
    if (!product || !product.inStock || product.stockQuantity < entry.quantity) throw new Error('One or more products are unavailable');
    subtotal += product.price * entry.quantity;
    items.push({
      product: product._id,
      title: product.title,
      image: product.image,
      price: product.price,
      quantity: entry.quantity,
      sellerName: product.sellerName || 'VYNZO Marketplace',
    });
  }
  return { cart, items, subtotal };
};

router.post('/orders/checkout', protect, async (req, res, next) => {
  try {
    const idempotencyKey = String(req.headers['idempotency-key'] || req.body.idempotencyKey || '').trim();
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(idempotencyKey)) return res.status(400).json({ success: false, message: 'A valid idempotency key is required' });
    const existing = await Order.findOne({ idempotencyKey });
    if (existing) return res.json({ success: true, order: existing, duplicate: true });

    const { cart, items, subtotal } = await calculateCart(req);
    const addressId = String(req.body.addressId || '');
    const address = req.user.addresses.id(addressId);
    if (!address) return res.status(400).json({ success: false, message: 'Choose a valid delivery address' });
    const deliveryCheck = await checkDeliveryServiceability(address.pincode, subtotal);
    const deliveryMethod = req.body.deliveryMethod === 'express' ? 'express' : 'standard';
    const paymentMethod = ['COD', 'UPI', 'CARD', 'RAZORPAY'].includes(req.body.paymentMethod) ? req.body.paymentMethod : '';
    if (!paymentMethod) return res.status(400).json({ success: false, message: 'Choose a valid payment method' });
    const couponCode = String(req.body.couponCode || '').trim().toUpperCase();
    const discount = couponCode === 'VYNZO10' ? Math.round(subtotal * 0.10) : 0;
    const deliveryCharge = deliveryMethod === 'express' ? deliveryCheck.rule.expressCharge : deliveryCheck.standardCharge;
    const total = Math.max(0, subtotal + deliveryCharge - discount);

    const order = await Order.create({
      orderNumber: `VZN-${Date.now().toString().slice(-10)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      customer: req.user._id,
      items,
      address: {
        name: address.name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      },
      deliveryMethod,
      couponCode,
      subtotal,
      deliveryCharge,
      discount,
      total,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'pending' : 'pending',
      orderStatus: 'placed',
      statusHistory: [{ status: 'placed' }],
      idempotencyKey,
    });

    cart.items = cart.items.filter((item) => item.saveForLater);
    await Cart.updateOne({ _id: cart._id }, { $set: { items: cart.items } });

    if (paymentMethod === 'COD') {
      await Promise.all(items.map((item) => Product.updateOne(
        { _id: item.product, stockQuantity: { $gte: item.quantity } },
        { $inc: { stockQuantity: -item.quantity } },
      )));
      return res.status(201).json({ success: true, order });
    }

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      await Order.deleteOne({ _id: order._id });
      return res.status(503).json({ success: false, message: 'Online payments are not configured' });
    }
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const razorpayOrder = await razorpay.orders.create({
      amount: total * 100,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: { orderId: String(order._id) },
    });
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();
    res.status(201).json({
      success: true,
      order,
      razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/payments/verify', protect, async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Complete payment verification details are required' });
    }
    const order = await Order.findOne({ _id: orderId, customer: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.paymentStatus === 'paid') return res.json({ success: true, order, duplicate: true });
    if (!process.env.RAZORPAY_KEY_SECRET) return res.status(503).json({ success: false, message: 'Payment verification is unavailable' });
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    if (expected !== razorpay_signature) {
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(400).json({ success: false, message: 'Payment signature verification failed' });
    }
    order.razorpayPaymentId = razorpay_payment_id;
    order.paymentStatus = 'paid';
    order.orderStatus = 'confirmed';
    order.statusHistory.push({ status: 'confirmed' });
    await order.save();
    await Promise.all(order.items.map((item) => Product.updateOne(
      { _id: item.product, stockQuantity: { $gte: item.quantity } },
      { $inc: { stockQuantity: -item.quantity } },
    )));
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

router.get('/orders', protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
});

router.get('/orders/:id', protect, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Order not found' });
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id }).lean();
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:id/cancel', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (!['placed', 'confirmed', 'packed'].includes(order.orderStatus)) return res.status(409).json({ success: false, message: 'This order can no longer be cancelled' });
    order.orderStatus = 'cancelled';
    order.statusHistory.push({ status: 'cancelled' });
    if (order.paymentStatus === 'paid') order.paymentStatus = 'refunded';
    await order.save();
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:id/return', protect, async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.orderStatus !== 'delivered') return res.status(409).json({ success: false, message: 'Returns can be requested after delivery' });
    order.orderStatus = 'return_requested';
    order.statusHistory.push({ status: 'return_requested' });
    await order.save();
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

router.patch('/operations/orders/:id/status', protect, authorize('administrator', 'seller', 'delivery_partner'), async (req, res, next) => {
  try {
    const allowed = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'refunded'];
    const status = String(req.body.status || '');
    if (!allowed.includes(status)) return res.status(400).json({ success: false, message: 'Invalid order status' });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    order.orderStatus = status;
    order.statusHistory.push({ status });
    await order.save();
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

router.post('/payments/webhook', async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !signature) return res.status(400).json({ success: false, message: 'Webhook verification required' });
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(req.body).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
  }
  res.json({ success: true, received: true });
});

module.exports = router;
