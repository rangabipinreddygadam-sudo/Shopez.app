require('dotenv').config();

const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const multer = require('multer');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');
const healthRoutes = require('./routes/healthRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const authRoutes = require('./routes/authRoutes');
const accountRoutes = require('./routes/accountRoutes');
const orderRoutes = require('./routes/orderRoutes');
const operationsRoutes = require('./routes/operationsRoutes');
const locationRoutes = require('./routes/locationRoutes');
const classifiedRoutes = require('./routes/classifiedRoutes');
const bannerRoutes = require('./routes/bannerRoutes');
const { protect } = require('./middleware/authMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const port = process.env.PORT || 5000;

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      const allowed = new Set([
        process.env.CLIENT_URL,
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://10.151.159.162:5173',
      ].filter(Boolean));
      const lanOrigin = /^http:\/\/(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}):5173$/.test(origin || '');
      if (!origin || allowed.has(origin) || lanOrigin) return callback(null, true);
      return callback(new Error('Origin is not allowed by CORS'));
    },
  }),
);
app.use(express.json({ limit: '1mb' }));
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, callback) => callback(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, callback) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return callback(new Error('Only JPEG, PNG, WEBP and GIF images are allowed'));
    callback(null, true);
  },
});
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.post('/api/classifieds/upload-images', protect, upload.array('images', 10), (req, res) => {
  res.status(201).json({
    success: true,
    urls: (req.files || []).map((file) => `${req.protocol}://${req.get('host')}/uploads/${file.filename}`),
  });
});

app.use('/api', healthRoutes);
app.use('/api', productRoutes);
app.use('/api', cartRoutes);
app.use('/api', authRoutes);
app.use('/api', locationRoutes);
app.use('/api', classifiedRoutes);
app.use('/api', bannerRoutes);
app.use('/api', accountRoutes);
app.use('/api', orderRoutes);
app.use('/api', operationsRoutes);

const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (error) => {
    if (error) next(error);
  });
});

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error('Missing JWT_SECRET. Set JWT_SECRET in the server .env file.');
    process.exit(1);
  }
  try {
    await connectDB();
  } catch (error) {
    console.warn(`Database unavailable: ${error.message}`);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`VYNZO API listening on http://10.151.159.162:${port}`);
  });
};

startServer();
