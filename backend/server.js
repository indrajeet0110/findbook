import dns from 'dns';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Resolve directory and load .env immediately
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

// Configure public DNS resolvers to handle SRV lookups on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // Ignore if not supported
}

import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import bookRoutes from './routes/books.js';
import orderRoutes from './routes/orders.js';
import addressRoutes from './routes/addresses.js';
import notificationRoutes from './routes/notifications.js';
import contactRoutes from './routes/contact.js';
import categoryRoutes from './routes/categories.js';
import adminRoutes from './routes/admin.js';
import deliveryRoutes from './routes/delivery.js';
import uploadRoutes from './routes/upload.js';
import mapRoutes from './routes/map.js';
import hubRoutes from './routes/hub.js';
import cartRoutes from './routes/cart.js';
import transactionRoutes from './routes/transactions.js';
import returnRoutes from './routes/returns.js';

// Connect to MongoDB
connectDB();

const app = express();

// Allowed origins for CORS (supports FRONTEND_URL from env + local dev ports)
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5174',
  'http://127.0.0.1:5173'
].filter(Boolean);

if (process.env.FRONTEND_URL && process.env.FRONTEND_URL.includes(',')) {
  process.env.FRONTEND_URL.split(',').map(u => u.trim()).forEach(u => {
    if (u && !allowedOrigins.includes(u)) allowedOrigins.push(u);
  });
}

// Global Middleware - Robust CORS handling
app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (Postman, curl, server-to-server)
    if (!origin) return callback(null, true);
    // Allow configured origins or wildcard
    if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    // Reflect origin for flexibility in production / preview deployments
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-access-token', 'x-refresh-token', 'x-user-id'],
  exposedHeaders: ['x-new-access-token', 'authorization']
}));
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

import { memoryCache } from './utils/cache.js';

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'FINDBOOKS Backend API',
    cache: memoryCache.getStats()
  });
});

// Mount All API Routes
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/contact-messages', contactRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/hub', hubRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/returns', returnRoutes);

// 404 Route Handler for undefined endpoints
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not found`
  });
});

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`FINDBOOKS Backend Server running on port ${PORT}`);
});
