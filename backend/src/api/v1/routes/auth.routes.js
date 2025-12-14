const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { authenticateToken } = require("../../../middlewares/auth.middleware");
const { validate, validateParams } = require("../../../middlewares/validate.middleware");
const { 
  loginSchema, 
  updateProfileSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  resetTokenSchema 
} = require("../validators/auth.validator");

// POST /api/v1/auth/login
router.post("/login", validate(loginSchema), authController.login);

// PATCH /api/v1/auth/edit-profile
router.patch("/edit-profile", authenticateToken, validate(updateProfileSchema), authController.updateProfile);

// POST /api/v1/auth/forgot-password
router.post("/forgot-password", validate(forgotPasswordSchema), authController.forgotPassword);

// POST /api/v1/auth/change-password
router.post("/change-password", authenticateToken, authController.changePassword);

// POST /api/v1/auth/reset-password/:token
router.post("/reset-password/:token", 
  validateParams(resetTokenSchema), 
  validate(resetPasswordSchema), 
  authController.resetPassword
);

module.exports = router;