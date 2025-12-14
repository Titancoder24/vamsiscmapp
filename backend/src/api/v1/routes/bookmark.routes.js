const express = require("express");
const router = express.Router();
const bookmarkController = require("../controllers/bookmark.controller");
const authMiddleware = require("../../../middlewares/auth.middleware");

// All routes require authentication (for students)
router.post(
  "/",
  authMiddleware.authenticateToken,
  bookmarkController.createBookmark
);

router.delete(
  "/:itemId",
  authMiddleware.authenticateToken,
  bookmarkController.deleteBookmark
);

router.get(
  "/",
  authMiddleware.authenticateToken,
  bookmarkController.getMyBookmarks
);

router.get(
  "/check/:itemId",
  authMiddleware.authenticateToken,
  bookmarkController.checkBookmark
);

module.exports = router;

