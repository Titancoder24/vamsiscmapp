// User roles
const ROLES = {
  ADMIN: "Admin",
  EMPLOYEE: "Employee",
  STUDENT: "Student",
};

// Role hierarchy - higher number = more permissions
const ROLE_HIERARCHY = {
  [ROLES.STUDENT]: 1,
  [ROLES.EMPLOYEE]: 2,
  [ROLES.ADMIN]: 3,
};

// Permissions mapping
const PERMISSIONS = {
  // User Management
  CREATE_USER: [ROLES.ADMIN],
  READ_USERS: [ROLES.ADMIN, ROLES.EMPLOYEE],
  UPDATE_USER: [ROLES.ADMIN],
  DELETE_USER: [ROLES.ADMIN],
  
  // Job Management
  CREATE_JOB: [ROLES.ADMIN, ROLES.EMPLOYEE],
  READ_JOBS: [ROLES.ADMIN, ROLES.EMPLOYEE],
  UPDATE_JOB: [ROLES.ADMIN, ROLES.EMPLOYEE],
  DELETE_JOB: [ROLES.ADMIN],
  PUBLISH_JOB: [ROLES.ADMIN, ROLES.EMPLOYEE],
  
  // Profile Management
  UPDATE_OWN_PROFILE: [ROLES.ADMIN, ROLES.EMPLOYEE, ROLES.STUDENT],
  
  // Student permissions
  TAKE_TEST: [ROLES.STUDENT],
  SUBMIT_ANSWER: [ROLES.STUDENT],
  VIEW_OWN_RESULTS: [ROLES.STUDENT],
  
  // Reports
  VIEW_REPORTS: [ROLES.ADMIN, ROLES.EMPLOYEE],
  EXPORT_REPORTS: [ROLES.ADMIN],
};

module.exports = {
  ROLES,
  ROLE_HIERARCHY,
  PERMISSIONS,
};
