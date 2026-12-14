const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.patch('/account/profile', async (req, res, next) => {
  try {
    const name = req.body.name === undefined ? req.user.name : String(req.body.name).trim();
    const phone = req.body.phone === undefined ? req.user.phone : String(req.body.phone).trim();
    if (name.length < 2 || name.length > 80) return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters' });
    if (phone && !/^[0-9+\- ]{7,18}$/.test(phone)) return res.status(400).json({ success: false, message: 'Enter a valid phone number' });
    req.user.name = name;
    req.user.phone = phone;
    if (typeof req.body.avatar === 'string') req.user.avatar = req.body.avatar.slice(0, 500);
    await req.user.save();
    res.json({ success: true, user: req.user.toSafeObject() });
  } catch (error) {
    next(error);
  }
});

router.patch('/account/password', async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ success: false, message: 'Current password and a valid new password are required' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
});

router.get('/account/addresses', (req, res) => {
  res.json({ success: true, addresses: req.user.addresses });
});

router.post('/account/addresses', async (req, res, next) => {
  try {
    const required = ['line1', 'city', 'state', 'pincode'];
    if (required.some((key) => !String(req.body[key] || '').trim())) return res.status(400).json({ success: false, message: 'Address line, city, state and pincode are required' });
    if (!/^[0-9]{6}$/.test(String(req.body.pincode))) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit pincode' });
    if (req.user.addresses.length >= 10) return res.status(400).json({ success: false, message: 'Maximum of 10 addresses allowed' });
    const address = {
      name: String(req.body.name || req.user.name).trim().slice(0, 80),
      phone: String(req.body.phone || req.user.phone).trim(),
      line1: String(req.body.line1).trim().slice(0, 200),
      line2: String(req.body.line2 || '').trim().slice(0, 200),
      city: String(req.body.city).trim().slice(0, 80),
      state: String(req.body.state).trim().slice(0, 80),
      pincode: String(req.body.pincode).trim(),
      latitude: Number.isFinite(Number(req.body.latitude)) ? Number(req.body.latitude) : undefined,
      longitude: Number.isFinite(Number(req.body.longitude)) ? Number(req.body.longitude) : undefined,
      formattedAddress: String(req.body.formattedAddress || '').trim().slice(0, 300),
      isDefault: req.body.isDefault === true || req.user.addresses.length === 0,
    };
    if (address.isDefault) req.user.addresses.forEach((item) => { item.isDefault = false; });
    req.user.addresses.push(address);
    await req.user.save();
    res.status(201).json({ success: true, addresses: req.user.addresses });
  } catch (error) {
    next(error);
  }
});

router.patch('/account/addresses/:addressId', async (req, res, next) => {
  try {
    const address = req.user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ success: false, message: 'Address not found' });
    for (const key of ['name', 'phone', 'line1', 'line2', 'city', 'state', 'pincode', 'formattedAddress']) {
      if (req.body[key] !== undefined) address[key] = String(req.body[key]).trim();
    }
    if (address.pincode && !/^[0-9]{6}$/.test(address.pincode)) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit pincode' });
    if (req.body.isDefault === true) {
      req.user.addresses.forEach((item) => { item.isDefault = false; });
      address.isDefault = true;
    }
    await req.user.save();
    res.json({ success: true, addresses: req.user.addresses });
  } catch (error) {
    next(error);
  }
});

router.delete('/account/addresses/:addressId', async (req, res, next) => {
  try {
    const address = req.user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ success: false, message: 'Address not found' });
    address.deleteOne();
    await req.user.save();
    res.json({ success: true, addresses: req.user.addresses });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
