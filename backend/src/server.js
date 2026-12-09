const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const {
  getAllowedOrigins,
  isOriginAllowed,
  validateRuntimeConfig,
} = require('./utils/runtimeConfig');
const {
  createRateLimiter,
  securityHeaders,
} = require('./middleware/securityMiddleware');
const auditRoutes = require('./routes/auditRoutes');
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const customerOrderRoutes = require('./routes/customerOrderRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const productRoutes = require('./routes/productRoutes');
const purchaseOrderRoutes = require('./routes/purchaseOrderRoutes');
const reportRoutes = require('./routes/reportRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const returnRoutes = require('./routes/returnRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const stockRoutes = require('./routes/stockRoutes');
const stockTransferRoutes = require('./routes/stockTransferRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const warehouseRoutes = require('./routes/warehouseRoutes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(securityHeaders);
const allowedOrigins = getAllowedOrigins(process.env.CORS_ORIGIN);
app.use(cors({
  origin(origin, callback) {
    if (isOriginAllowed(origin, allowedOrigins, process.env.NODE_ENV)) {
      return callback(null, true);
    }
    const error = new Error('Origin not allowed by CORS');
    error.status = 403;
    return callback(error);
  },
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Inventory Management System API is running',
  });
});

app.get('/api/ready', (req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  return res.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? 'ready' : 'not_ready',
    database: databaseReady ? 'connected' : 'disconnected',
  });
});

app.use('/api/audit-logs', auditRoutes);
app.use('/api/auth', createRateLimiter({ windowMs: 60 * 1000, max: 30 }), authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/customer-orders', customerOrderRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/products', productRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/stock-transfers', stockTransferRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/warehouses', warehouseRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  validateRuntimeConfig();
  if (process.env.MONGO_URI) {
    await connectDB();
  } else {
    console.log('MONGO_URI not set; starting server without database connection.');
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

module.exports = { app, startServer };
