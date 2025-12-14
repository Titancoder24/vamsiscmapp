const express = require("express");
const router = express.Router();
const studentAuthController = require("../controllers/studentAuth.controller");
const { authenticateToken } = require("../../../middlewares/auth.middleware");

// Student login
router.post("/login", 
  studentAuthController.login
);

// Student registration (public)
router.post("/register", 
  studentAuthController.register
);

// Google OAuth login/register
router.post("/google", 
  studentAuthController.googleAuth
);

// Get student profile
router.get("/profile", 
  authenticateToken,
  studentAuthController.getProfile
);

// Update student profile
router.patch("/profile", 
  authenticateToken,
  studentAuthController.updateProfile
);

// Change password
router.patch("/change-password", 
  authenticateToken,
  studentAuthController.changePassword
);

// Forgot password
router.post("/forgot-password", 
  studentAuthController.forgotPassword
);

// Reset password
router.post("/reset-password", 
  studentAuthController.resetPassword
);

// Logout
router.post("/logout", 
  authenticateToken,
  studentAuthController.logout
);

module.exports = router;
