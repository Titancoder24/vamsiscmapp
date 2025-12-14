const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const { authenticateToken, authorizeRoles } = require("../../../middlewares/auth.middleware");
const { validate, validateParams } = require("../../../middlewares/validate.middleware");
const { createUserSchema, updateUserSchema, userIdSchema } = require("../validators/user.validator");

// GET /api/v1/users - Admin only
router.get("/", authenticateToken, authorizeRoles("Admin"), userController.getUsers);


// POST /api/v1/users - Admin only
router.post("/", authenticateToken, authorizeRoles("Admin"), validate(createUserSchema), userController.createUser);


// PATCH /api/v1/users/:id - Admin only
router.patch("/:id", authenticateToken, authorizeRoles("Admin"), validateParams(userIdSchema), validate(updateUserSchema), userController.updateUser);

// DELETE /api/v1/users/:id - Admin only
router.delete("/:id", authenticateToken, authorizeRoles("Admin"), validateParams(userIdSchema), userController.deleteUser);

// DELETE /api/v1/users/account/delete - Self-deletion (any authenticated user)
router.delete("/account/delete", authenticateToken, userController.deleteOwnAccount);

module.exports = router;