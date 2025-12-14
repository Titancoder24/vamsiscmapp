const jwt = require("jsonwebtoken");
const config = require("../config");

// Middleware to check JWT access token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  console.log('🔍 Auth check - Headers:', { 
    authorization: authHeader ? 'Present' : 'Missing',
    userAgent: req.headers['user-agent']?.substring(0, 50)
  });

  if (!authHeader?.startsWith("Bearer ")) {
    console.log('❌ Auth failed - No Bearer token');
    return res.status(401).json({ message: "Access denied. No token provided." });
  }

  const token = authHeader.split(" ")[1];
  console.log('🔑 Token received:', token ? `${token.substring(0, 20)}...` : 'Empty');

  try {
    if (!config.jwtSecret) {
      console.error('❌ JWT_SECRET not configured');
      return res.status(500).json({ message: "Server configuration error" });
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded; // decoded = { id, email, role }
    console.log('✅ Auth successful - User:', { id: decoded.id, email: decoded.email, role: decoded.role });
    next();
  } catch (error) {
    console.log('❌ Auth failed - Token verification:', error.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// Optional authentication middleware - doesn't fail if no token provided
const authenticateTokenOptional = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    // No token provided - continue without user info
    req.user = null;
    return next();
  }

  const token = authHeader.split(" ")[1];

  try {
    if (!config.jwtSecret) {
      // If JWT secret not configured, continue without user
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded; // decoded = { id, email, role }
    next();
  } catch (error) {
    // Token invalid or expired - continue without user info
    req.user = null;
    next();
  }
};

// Middleware to restrict access based on user roles
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden: Access denied" });
    }
    next();
  };
};

module.exports = {
  authenticateToken,
  authenticateTokenOptional,
  authorizeRoles,
};