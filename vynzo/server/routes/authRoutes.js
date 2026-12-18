const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again later.' },
});

const signToken = (user) => jwt.sign(
  { sub: String(user._id), role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '7d', issuer: 'vynzo', audience: 'vynzo-client' },
);

const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validPhone = (phone) => /^\+?[0-9]{7,15}$/.test(phone);

router.post('/auth/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');
    const role = req.body.role === 'seller' ? 'seller' : 'customer';

    if (name.length < 2 || name.length > 80) return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters' });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    if (!validPhone(phone)) return res.status(400).json({ success: false, message: 'Enter a valid mobile number (7 to 15 digits)' });
    if (password.length < 8 || password.length > 128) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    if (password !== confirmPassword) return res.status(400).json({ success: false, message: 'Passwords do not match' });
    if (await User.exists({ email })) return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    if (await User.exists({ phone })) return res.status(409).json({ success: false, message: 'An account with this mobile number already exists' });

    const user = await User.create({ name, email, phone, password, role });
    const token = signToken(user);
    res.status(201).json({ success: true, token, user: user.toSafeObject() });
  } catch (error) {
    if (error?.code === 11000) {
      const field = error.keyPattern?.phone ? 'mobile number' : 'email';
      return res.status(409).json({ success: false, message: `An account with this ${field} already exists` });
    }
    next(error);
  }
});

const handleLogin = (requiredRole) => async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!validEmail(email) || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !user.isActive || !(await user.comparePassword(password)) || (requiredRole && user.role !== requiredRole)) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    user.lastLoginAt = new Date();
    await user.save();
    res.json({ success: true, token: signToken(user), user: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

router.post('/auth/login', loginLimiter, handleLogin());
router.post('/auth/admin/login', loginLimiter, handleLogin('administrator'));

router.get('/auth/me', protect, (req, res) => {
  res.json({ success: true, user: req.user.toSafeObject() });
});

router.post('/auth/forgot-password', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email }).select('+resetPasswordTokenHash +resetPasswordExpires');
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      if (process.env.NODE_ENV !== 'production') {
        return res.json({
          success: true,
          message: 'Password reset instructions generated.',
          resetToken: rawToken,
        });
      }
    }
    res.json({ success: true, message: 'If the account exists, password reset instructions have been sent.' });
  } catch (error) {
    next(error);
  }
});

router.post('/auth/reset-password', async (req, res, next) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.password || '');
    if (!token || password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: 'A valid token and new password are required' });
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordExpires');
    if (!user) return res.status(400).json({ success: false, message: 'Reset token is invalid or expired' });
    user.password = password;
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ success: true, message: 'Password reset successful' });
  } catch (error) {
    next(error);
  }
});

router.post('/auth/logout', protect, (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
