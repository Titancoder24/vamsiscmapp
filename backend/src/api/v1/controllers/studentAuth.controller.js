const Student = require("../../../models/student.model");
const { sendSuccess, ApiError } = require("../../../utils/response");
const { SUCCESS, ERROR } = require("../../../constants/messages");
const httpStatus = require("../../../constants/httpStatus");
const sendEmail = require("../../../jobs/email.job");

// Student login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      throw new ApiError("Email and password are required", httpStatus.BAD_REQUEST);
    }
    
    // Normalize email to lowercase (since schema stores emails in lowercase)
    const normalizedEmail = email.toLowerCase().trim();
    console.log("🔐 Student login attempt with email:", normalizedEmail);

    const student = await Student.findOne({ email: normalizedEmail });
    if (!student) {
      console.log("❌ Student not found for email:", normalizedEmail);
      throw new ApiError(ERROR.INVALID_CREDENTIALS, httpStatus.UNAUTHORIZED);
    }

    const isMatch = await student.comparePassword(password);
    if (!isMatch) {
      console.log("❌ Password mismatch for email:", normalizedEmail);
      throw new ApiError(ERROR.INVALID_CREDENTIALS, httpStatus.UNAUTHORIZED);
    }

    // Check if student is active
    if (student.status !== 'Active') {
      throw new ApiError("Account is not active", httpStatus.FORBIDDEN);
    }

    // Update last login
    student.lastLogin = new Date();
    await student.save();

    // Generate access token
    const token = student.generateAuthToken();

    const responseData = {
      token,
      user: {
        id: student._id,
        name: student.fullName,
        email: student.email,
        role: student.role,
        studentId: student.studentId,
        batch: student.batch,
        course: student.course,
        lastLogin: student.lastLogin,
        provider: 'email'
      },
    };

    return sendSuccess(res, SUCCESS.LOGIN_SUCCESS, responseData);
  } catch (error) {
    next(error);
  }
};

// Student registration
exports.register = async (req, res, next) => {
  try {
    const { fullName, email, mobile, password, batch, course } = req.body;

    // Check if student already exists
    const existingStudent = await Student.findOne({ email });
    if (existingStudent) {
      throw new ApiError("Student with this email already exists", httpStatus.CONFLICT);
    }

    // Set default course if not provided or if it doesn't start with UPSC
    let finalCourse = course || "UPSC";
    if (!finalCourse.startsWith("UPSC")) {
      finalCourse = `UPSC ${finalCourse}`;
    }

    const studentData = {
      fullName,
      email,
      mobile,
      passwordHash: password,
      batch,
      course: finalCourse,
      status: 'Active'
    };

    const student = new Student(studentData);
    await student.save();

    // Generate token
    const token = student.generateAuthToken();

    const responseData = {
      token,
      user: {
        id: student._id,
        name: student.fullName,
        email: student.email,
        role: student.role,
        studentId: student.studentId,
        batch: student.batch,
        course: student.course,
        provider: 'email'
      },
    };

    return sendSuccess(res, "Registration successful", responseData, httpStatus.CREATED);
  } catch (error) {
    next(error);
  }
};

// Google OAuth authentication
exports.googleAuth = async (req, res, next) => {
  try {
    const { name, email, googleId, avatar } = req.body;

    if (!name || !email || !googleId) {
      throw new ApiError("Name, email, and Google ID are required", httpStatus.BAD_REQUEST);
    }

    // Check if student exists
    let student = await Student.findOne({ email });

    if (student) {
      // Update last login
      student.lastLogin = new Date();
      await student.save();
    } else {
      // Create new student
      // Generate secure random password for Google OAuth users
      const crypto = require('crypto');
      const securePassword = crypto.randomBytes(32).toString('hex');
      
      student = new Student({
        fullName: name,
        email,
        mobile: '0000000000', // Placeholder
        passwordHash: securePassword, // Use secure random password instead of Google ID
        batch: new Date().getFullYear().toString(),
        course: 'UPSC', // Default course for Google OAuth users
        status: 'Active',
        lastLogin: new Date()
      });

      await student.save();
    }

    // Generate token
    const token = student.generateAuthToken();

    const responseData = {
      token,
      user: {
        id: student._id,
        name: student.fullName,
        email: student.email,
        role: student.role,
        studentId: student.studentId,
        batch: student.batch,
        course: student.course,
        lastLogin: student.lastLogin,
        avatar,
        provider: 'google'
      },
    };

    return sendSuccess(res, SUCCESS.LOGIN_SUCCESS, responseData);
  } catch (error) {
    next(error);
  }
};

// Get student profile
exports.getProfile = async (req, res, next) => {
  try {
    const student = await Student.findById(req.user.id).select('-passwordHash -resetPasswordToken');
    
    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }

    return sendSuccess(res, "Profile fetched successfully", student);
  } catch (error) {
    next(error);
  }
};

// Update student profile
exports.updateProfile = async (req, res, next) => {
  try {
    const updates = req.body;
    
    // Remove fields that shouldn't be updated via this endpoint
    delete updates.email;
    delete updates.studentId;
    delete updates.role;
    delete updates.passwordHash;

    const student = await Student.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    ).select('-passwordHash -resetPasswordToken');

    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }

    return sendSuccess(res, "Profile updated successfully", student);
  } catch (error) {
    next(error);
  }
};

// Change password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const student = await Student.findById(req.user.id);
    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }

    // Verify current password
    const isMatch = await student.comparePassword(currentPassword);
    if (!isMatch) {
      throw new ApiError("Current password is incorrect", httpStatus.BAD_REQUEST);
    }

    // Update password
    student.passwordHash = newPassword;
    student.autoGeneratedPassword = false;
    await student.save();

    return sendSuccess(res, "Password changed successfully");
  } catch (error) {
    next(error);
  }
};

// Forgot password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const student = await Student.findOne({ email });
    if (!student) {
      // Don't reveal if email exists or not
      return sendSuccess(res, "If email exists, password reset link has been sent");
    }

    // Generate reset token
    const resetToken = student.generatePasswordResetToken();
    await student.save();

    // Send email (implement your email service)
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
    
    try {
      await sendEmail({
        to: email,
        subject: 'Password Reset Request',
        html: `
          <h2>Password Reset Request</h2>
          <p>Click the link below to reset your password:</p>
          <a href="${resetUrl}">Reset Password</a>
          <p>This link will expire in 15 minutes.</p>
        `
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      // Clear the reset token if email fails
      student.clearPasswordResetToken();
      await student.save();
      throw new ApiError("Failed to send reset email", httpStatus.INTERNAL_SERVER_ERROR);
    }

    return sendSuccess(res, "Password reset link sent to your email");
  } catch (error) {
    next(error);
  }
};

// Reset password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    // Find student with valid reset token
    const student = await Student.findOne({
      resetPasswordToken: require('crypto').createHash('sha256').update(token).digest('hex'),
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!student) {
      throw new ApiError("Invalid or expired reset token", httpStatus.BAD_REQUEST);
    }

    // Update password
    student.passwordHash = password;
    student.clearPasswordResetToken();
    student.autoGeneratedPassword = false;
    await student.save();

    return sendSuccess(res, "Password reset successfully");
  } catch (error) {
    next(error);
  }
};

// Logout
exports.logout = async (req, res, next) => {
  try {
    // In a stateless JWT system, logout is typically handled client-side
    // by removing the token. Here we just send a success response.
    // In a more complex system, you might maintain a blacklist of tokens.
    
    return sendSuccess(res, "Logged out successfully");
  } catch (error) {
    next(error);
  }
};
