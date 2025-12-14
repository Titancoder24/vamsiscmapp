const express = require("express");
const router = express.Router();
const studentController = require("../controllers/student.controller");
const { authenticateToken, authorizeRoles } = require("../../../middlewares/auth.middleware");
const { validate, validateParams, validateQuery } = require("../../../middlewares/validate.middleware");
const { 
  createStudentSchema, 
  updateStudentSchema, 
  studentIdSchema,
  batchSchema,
  courseSchema,
  statusUpdateSchema,
  queryFiltersSchema
} = require("../validators/student.validator");

// GET /api/v1/students - Get all students with optional filters
router.get("/", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validateQuery(queryFiltersSchema),
  studentController.getStudents
);

// GET /api/v1/students/:id - Get student by ID
router.get("/:id", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validateParams(studentIdSchema),
  studentController.getStudentById
);

// POST /api/v1/students - Create new student
router.post("/", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validate(createStudentSchema),
  studentController.createStudent
);

// PUT /api/v1/students/:id - Update student
router.put("/:id", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validateParams(studentIdSchema),
  validate(updateStudentSchema),
  studentController.updateStudent
);

// DELETE /api/v1/students/:id - Delete student
router.delete("/:id", 
  authenticateToken, 
  authorizeRoles("Admin"),
  validateParams(studentIdSchema),
  studentController.deleteStudent
);

// GET /api/v1/students/batch/:batch - Get students by batch
router.get("/batch/:batch", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validateParams(batchSchema),
  studentController.getStudentsByBatch
);

// GET /api/v1/students/course/:course - Get students by course
router.get("/course/:course", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validateParams(courseSchema),
  studentController.getStudentsByCourse
);

// PATCH /api/v1/students/:id/status - Update student status
router.patch("/:id/status", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validateParams(studentIdSchema),
  validate(statusUpdateSchema),
  studentController.updateStudentStatus
);

// GET /api/v1/students/:id/activity - Get student activity data
router.get("/:id/activity", 
  authenticateToken, 
  authorizeRoles("Admin", "Employee"),
  validateParams(studentIdSchema),
  studentController.getStudentActivity
);

module.exports = router;
