require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./config/db');

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET environment variable');
  process.exit(1);
}

const app = express();
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

app.disable('x-powered-by');
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", 'data:', 'https://images.unsplash.com']
    }
  }
}));
app.use(cors({
  origin(origin, callback) {
    const allowed = (process.env.FRONTEND_URL || 'http://localhost:5173')
      .split(',')
      .map(value => value.trim())
      .filter(Boolean);
    if (!origin || allowed.includes(origin)) return callback(null, true);
    callback(Object.assign(new Error('Origin not allowed'), { status: 403 }));
  },
  credentials: true
}));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(uploadDir));

app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'unavailable', database: 'disconnected' });
  }
});
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api', require('./routes/catalogRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));
app.use('/api', require('./routes/shopRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

const frontendDir = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDir)) {
  app.use(express.static(frontendDir));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/') && !req.path.startsWith('/uploads/') &&
        req.accepts(['html', 'json']) === 'html') {
      return res.sendFile(path.join(frontendDir, 'index.html'));
    }
    next();
  });
}

app.use((req, res, next) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

app.use(require('./middleware/errorHandler'));

const port = Number(process.env.PORT || 5000);
const server = app.listen(port, () => console.log(`FreshMart API listening on http://localhost:${port}`));

function shutdown() {
  server.close(() => {
    db.end().catch(() => {}).finally(() => process.exit(0));
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
