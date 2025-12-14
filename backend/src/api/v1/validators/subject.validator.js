const Joi = require("joi");

const createSubject = {
  body: Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required()
      .messages({
        "string.empty": "Subject name is required",
        "string.min": "Subject name must be at least 2 characters",
        "string.max": "Subject name cannot exceed 100 characters"
      }),
    code: Joi.string()
      .trim()
      .min(2)
      .max(10)
      .pattern(/^[A-Z0-9]+$/)
      .required()
      .messages({
        "string.empty": "Subject code is required",
        "string.min": "Subject code must be at least 2 characters",
        "string.max": "Subject code cannot exceed 10 characters",
        "string.pattern.base": "Subject code must contain only uppercase letters and numbers"
      }),
    status: Joi.string()
      .valid("active", "inactive")
      .optional()
      .default("active")
  })
};

const updateSubject = {
  body: Joi.object({
    name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .optional()
      .messages({
        "string.min": "Subject name must be at least 2 characters",
        "string.max": "Subject name cannot exceed 100 characters"
      }),
    code: Joi.string()
      .trim()
      .min(2)
      .max(10)
      .pattern(/^[A-Z0-9]+$/)
      .optional()
      .messages({
        "string.min": "Subject code must be at least 2 characters",
        "string.max": "Subject code cannot exceed 10 characters",
        "string.pattern.base": "Subject code must contain only uppercase letters and numbers"
      }),
    status: Joi.string()
      .valid("active", "inactive")
      .optional()
  }).min(1).messages({
    "object.min": "At least one field must be provided for update"
  })
};

module.exports = {
  createSubject,
  updateSubject
};
