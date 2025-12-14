const express = require("express");
const router = express.Router();
const rssFeedController = require("../controllers/rssFeed.controller");
const authMiddleware = require("../../../middlewares/auth.middleware");

// Public routes - anyone can view RSS feeds from database
router.get("/", rssFeedController.getRSSFeedItems);

// Protected route - fetch RSS feeds from rss.app URL and save to database
router.get(
  "/fetch",
  authMiddleware.authenticateToken,
  rssFeedController.fetchRSSFeedFromRSSApp
);

// Public detail + AI routes
router.get("/:id", rssFeedController.getRSSFeedItem);
router.post("/:id/gist", rssFeedController.generateRSSGist);
// MCQ generation - optional auth (if authenticated, saves to user's collection)
router.post("/:id/mcq", authMiddleware.authenticateTokenOptional, rssFeedController.generateRSSMCQ);

// Protected routes - delete RSS feed items
router.delete(
  "/:id",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  rssFeedController.deleteRSSFeedItem
);

router.delete(
  "/bulk/delete",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  rssFeedController.deleteMultipleRSSFeedItems
);

module.exports = router;

