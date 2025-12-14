const cacheService = require('../services/cache.service');

// Performance monitoring and optimization middleware
const performanceMiddleware = {
  // Request timing middleware
  requestTimer: (req, res, next) => {
    req.startTime = process.hrtime.bigint();
    
    // Override the end method to add timing header before response is sent
    const originalEnd = res.end;
    res.end = function(...args) {
      const endTime = process.hrtime.bigint();
      const duration = Number(endTime - req.startTime) / 1000000; // Convert to milliseconds
      
      // Log slow requests (>1000ms)
      if (duration > 1000) {
        console.warn(`🐌 Slow request detected: ${req.method} ${req.url} - ${duration.toFixed(2)}ms`);
      }
      
      // Add timing header before response is sent
      if (!res.headersSent) {
        res.set('X-Response-Time', `${duration.toFixed(2)}ms`);
      }
      
      // Call the original end method
      originalEnd.apply(this, args);
    };
    
    next();
  },

  // Memory usage monitoring
  memoryMonitor: (req, res, next) => {
    const memUsage = process.memoryUsage();
    const memUsageMB = {
      rss: Math.round(memUsage.rss / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      external: Math.round(memUsage.external / 1024 / 1024)
    };

    // Warn if memory usage is high (>500MB heap)
    if (memUsageMB.heapUsed > 500) {
      console.warn(`⚠️ High memory usage: ${JSON.stringify(memUsageMB)}`);
    }

    req.memoryUsage = memUsageMB;
    next();
  },

  // Cache middleware for GET requests
  cacheMiddleware: (ttl = 300) => { // Default 5 minutes
    return async (req, res, next) => {
      // Only cache GET requests
      if (req.method !== 'GET') {
        return next();
      }

      // Skip caching for authenticated user-specific data
      const skipPaths = ['/profile', '/my-tests', '/my-attempts', '/answer-evaluations'];
      if (skipPaths.some(path => req.path.includes(path))) {
        return next();
      }

      const cacheKey = `api:${req.originalUrl}:${req.user?.id || 'anonymous'}`;
      
      try {
        const cachedData = await cacheService.get(cacheKey);
        if (cachedData) {
          res.set('X-Cache', 'HIT');
          return res.json(cachedData);
        }
      } catch (error) {
        console.error('Cache read error:', error);
      }

      // Store original json method
      const originalJson = res.json;
      
      // Override json method to cache response
      res.json = function(data) {
        // Cache successful responses only
        if (res.statusCode >= 200 && res.statusCode < 300) {
          cacheService.set(cacheKey, data, ttl).catch(err => {
            console.error('Cache write error:', err);
          });
        }
        
        res.set('X-Cache', 'MISS');
        return originalJson.call(this, data);
      };

      next();
    };
  },

  // Database query optimization middleware
  queryOptimizer: (req, res, next) => {
    // Add query hints for better performance
    req.queryHints = {
      lean: true, // Return plain objects instead of Mongoose documents
      limit: parseInt(req.query.limit) || 50, // Default pagination
      skip: parseInt(req.query.skip) || 0,
      sort: req.query.sort || { createdAt: -1 }
    };

    // Validate and sanitize pagination parameters
    if (req.queryHints.limit > 100) {
      req.queryHints.limit = 100; // Max 100 items per page
    }
    
    if (req.queryHints.skip < 0) {
      req.queryHints.skip = 0;
    }

    next();
  },

  // Connection pool monitoring
  connectionPoolMonitor: (req, res, next) => {
    const mongoose = require('mongoose');
    const connection = mongoose.connection;
    
    if (connection.readyState === 1) { // Connected
      const poolSize = connection.db?.serverConfig?.s?.poolSize || 0;
      const availableConnections = connection.db?.serverConfig?.s?.availableConnections || 0;
      
      // Warn if connection pool is running low
      if (availableConnections < 5) {
        console.warn(`⚠️ Low database connections available: ${availableConnections}/${poolSize}`);
      }
      
      req.dbPoolInfo = {
        poolSize,
        availableConnections,
        readyState: connection.readyState
      };
    }
    
    next();
  },

  // Request compression for large responses
  compressionMiddleware: (req, res, next) => {
    const originalJson = res.json;
    
    res.json = function(data) {
      const dataSize = JSON.stringify(data).length;
      
      // Add size header only if headers haven't been sent
      if (!res.headersSent) {
        res.set('X-Response-Size', `${dataSize} bytes`);
      }
      
      // Warn about large responses (>1MB)
      if (dataSize > 1024 * 1024) {
        console.warn(`📦 Large response detected: ${req.method} ${req.url} - ${(dataSize / 1024 / 1024).toFixed(2)}MB`);
      }
      
      return originalJson.call(this, data);
    };
    
    next();
  },

  // Health check endpoint
  healthCheck: (req, res) => {
    const mongoose = require('mongoose');
    const memUsage = process.memoryUsage();
    
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: {
        rss: Math.round(memUsage.rss / 1024 / 1024),
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024)
      },
      database: {
        status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        readyState: mongoose.connection.readyState
      },
      cache: {
        status: cacheService.isConnected ? 'connected' : 'disconnected'
      }
    };

    // Determine overall health status
    if (mongoose.connection.readyState !== 1) {
      health.status = 'unhealthy';
    }

    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(health);
  }
};

module.exports = performanceMiddleware;
