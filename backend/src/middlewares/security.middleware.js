const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

// Enhanced security middleware for production
const securityMiddleware = {
  // Helmet with custom configuration
  helmet: helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false, // Disable for API
  }),

  // Request size limits
  requestSizeLimit: (req, res, next) => {
    const maxSize = process.env.MAX_REQUEST_SIZE || '10mb';
    req.on('data', (chunk) => {
      if (req.socket.bytesRead > parseInt(maxSize.replace('mb', '')) * 1024 * 1024) {
        res.status(413).json({
          success: false,
          message: 'Request entity too large'
        });
        return;
      }
    });
    next();
  },

  // IP whitelist for admin endpoints (if needed)
  ipWhitelist: (allowedIPs = []) => {
    return (req, res, next) => {
      if (allowedIPs.length === 0) {
        return next();
      }

      const clientIP = req.ip || req.connection.remoteAddress;
      if (!allowedIPs.includes(clientIP)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied from this IP address'
        });
      }
      next();
    };
  },

  // Enhanced rate limiting for different endpoints
  createRateLimit: (windowMs, max, message) => {
    return rateLimit({
      windowMs,
      max,
      message: {
        success: false,
        message: message || 'Too many requests, please try again later.'
      },
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => {
        res.status(429).json({
          success: false,
          message: 'Rate limit exceeded',
          retryAfter: Math.round(windowMs / 1000)
        });
      }
    });
  },

  // Suspicious activity detection
  suspiciousActivityDetector: (req, res, next) => {
    // Skip preflight and safe reads
    if (req.method === 'OPTIONS' || req.method === 'GET') {
      return next();
    }

    // Skip test submission routes
    if (req.url.includes('/test-attempts/') && req.url.includes('/submit')) {
      return next();
    }

    // Skip RSS feed endpoints - they contain legitimate URLs that may trigger false positives
    if (req.url.includes('/rss-feeds/')) {
      return next();
    }

    // Skip security check for answer evaluation endpoints as they contain legitimate academic content
    // if (req.url.includes('/answer-evaluations/evaluate/')) {
    //   return next();
    // }

    const suspiciousPatterns = [
      /(\<script\>|\<\/script\>)/gi, // XSS attempts
      /(union\s+select|select\s+.*\s+from|insert\s+into|delete\s+from|update\s+.*\s+set|drop\s+table|create\s+table|alter\s+table)/gi, // More specific SQL injection patterns
      /(\.\.\/\.\.|\.\.\\\.\.|\.\.\/\.\.\/)/gi, // More specific path traversal (multiple ../)
      /(eval\(|javascript:|data:text\/html)/gi, // Code injection (more specific)
    ];

    // Only inspect body; avoid url/query false positives like "createdAt"
    const checkString = JSON.stringify(req.body || {});

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(checkString)) {
        console.warn(`🚨 Suspicious activity detected from IP ${req.ip}: ${pattern}`);
        console.warn(`🚨 Request body that triggered the filter:`, JSON.stringify(req.body));
        return res.status(400).json({
          success: false,
          message: 'Invalid request format'
        });
      }
    }
    next();
  },

  // Suspicious activity detection
  // suspiciousActivityDetector: (req, res, next) => {
  //   const suspiciousPatterns = [
  //     /(\<script\>|\<\/script\>)/gi, // XSS attempts
  //     /(union|select|insert|delete|update|drop|create|alter)/gi, // SQL injection
  //     /(\.\.|\/\.\.|\.\.\/)/gi, // Path traversal
  //     /(eval\(|javascript:|data:)/gi, // Code injection
  //   ];

  //   const checkString = JSON.stringify(req.body) + req.url + JSON.stringify(req.query);

  //   for (const pattern of suspiciousPatterns) {
  //     if (pattern.test(checkString)) {
  //       console.warn(`🚨 Suspicious activity detected from IP ${req.ip}: ${pattern}`);
  //       return res.status(400).json({
  //         success: false,
  //         message: 'Invalid request format'
  //       });
  //     }
  //   }

  //   next();
  // },

  // Request logging for security monitoring
  securityLogger: (req, res, next) => {
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const logData = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        userId: req.user?.id || 'anonymous'
      };

      // Log suspicious activities
      if (res.statusCode >= 400) {
        console.warn('🔍 Security Log:', JSON.stringify(logData));
      }
    });

    next();
  }
};

module.exports = securityMiddleware;
