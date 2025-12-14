const express = require("express");
const router = express.Router();
const subjectController = require("../controllers/subject.controller");
const authMiddleware = require("../../../middlewares/auth.middleware");
const { validate } = require("../../../middlewares/validate.middleware");
const subjectValidator = require("../validators/subject.validator");

// Public routes (for students to view active subjects)
router.get("/", subjectController.getSubjects);
router.get("/stats", subjectController.getSubjectStats);

// Protected routes (admin only) - require authentication
router.post(
  "/",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  validate(subjectValidator.createSubject.body),
  subjectController.createSubject
);

router.get("/:id", subjectController.getSubject);

router.put(
  "/:id",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  validate(subjectValidator.updateSubject.body),
  subjectController.updateSubject
);

router.delete(
  "/:id",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  subjectController.deleteSubject
);

router.patch(
  "/:id/toggle-status",
  authMiddleware.authenticateToken,
  authMiddleware.authorizeRoles("Admin", "Employee"),
  subjectController.toggleSubjectStatus
);

module.exports = router;
