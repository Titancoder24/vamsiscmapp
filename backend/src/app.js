const express = require("express");
const morgan = require("morgan");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const compression = require('compression');

const routes = require("./api/v1/routes/index"); // Entry point for /api/v1/*
const { errorHandler, notFound } = require('./middlewares/error.middleware');
const securityMiddleware = require('./middlewares/security.middleware');
const performanceMiddleware = require('./middlewares/performance.middleware');
const cacheService = require('./services/cache.service');

const app = express();

// Initialize cache service - DISABLED for development (no local Redis needed)
// cacheService.connect().catch(err => {
//   console.warn('Cache service initialization failed:', err.message);
// });
console.log('📝 Cache service disabled - using MongoDB Atlas only');

// ─── Security & Performance Middlewares ─────────────────
app.use(compression()); // Enable gzip compression
app.use(performanceMiddleware.requestTimer);
app.use(performanceMiddleware.memoryMonitor);
app.use(performanceMiddleware.connectionPoolMonitor);

// ─── Basic Middlewares ───────────────────────────────────
// Skip JSON parsing for file upload routes
app.use((req, res, next) => {
  // Skip JSON parsing for routes that handle file uploads
  if (req.path.includes('/evaluate/file') || 
      req.path.includes('/generate/file') || 
      req.path.includes('/upload')) {
    return next();
  }
  express.json({ limit: process.env.MAX_REQUEST_SIZE || '10mb' })(req, res, next);
});

// Skip URL encoded parsing for file upload routes
app.use((req, res, next) => {
  // Skip URL encoded parsing for routes that handle file uploads
  if (req.path.includes('/evaluate/file') || 
      req.path.includes('/generate/file') || 
      req.path.includes('/upload')) {
    return next();
  }
  express.urlencoded({ extended: true, limit: process.env.MAX_REQUEST_SIZE || '10mb' })(req, res, next);
});

// ─── CORS Configuration ──────────────────────────────────
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ["http://localhost:5173", "http://localhost:5002", "http://localhost:5174","http://upscvamsi.freelancersgpt.com","http://upscvamsiadmin.freelancersgpt.com"];

app.use(cors({
  origin: allowedOrigins,
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
  credentials: true,
  optionsSuccessStatus: 200
}));

app.use(securityMiddleware.helmet);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Move these to the end of the middleware stack
app.use(securityMiddleware.securityLogger);
app.use(securityMiddleware.suspiciousActivityDetector);

// ─── Rate Limiting ───────────────────────────────────────
// Enhanced rate limiting for high concurrency
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 500, // Increased for 1000 concurrent users
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  // Skip successful requests to reduce load
  skipSuccessfulRequests: false,
  // Skip failed requests to prevent abuse
  skipFailedRequests: true,
});

// Apply different rate limits for different endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit auth attempts
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later.",
  },
});

app.use('/api/v1/auth', authLimiter);
app.use('/api/v1/student-auth', authLimiter);
app.use(limiter);

// ─── Health Check Route ──────────────────────────────────
app.get('/health', performanceMiddleware.healthCheck);

// ─── API Routes with Caching ─────────────────────────────
app.use("/api/v1", performanceMiddleware.cacheMiddleware(300), routes); // 5-minute cache

// ─── 404 Handler ─────────────────────────────────────────
app.use(notFound);

// ─── Global Error Handler ────────────────────────────────
app.use(errorHandler);

module.exports = app;
