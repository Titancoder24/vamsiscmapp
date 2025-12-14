const express = require("express");
const router = express.Router();
const rssWidgetController = require("../controllers/rssWidget.controller");
const authMiddleware = require("../../../middlewares/auth.middleware");

// Public route - get enabled widgets (for users)
router.get("/enabled", rssWidgetController.getEnabledWidgets);

// Protected routes - admin only
router.get(
  "/",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  rssWidgetController.getAllWidgets
);

router.patch(
  "/:widgetId/status",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  rssWidgetController.updateWidgetStatus
);

router.patch(
  "/bulk-update",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  rssWidgetController.bulkUpdateWidgetStatuses
);

module.exports = router;

