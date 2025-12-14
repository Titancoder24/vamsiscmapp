const Subject = require("../../../models/subject.model");
const { sendSuccess, sendError, ApiError } = require("../../../utils/response");
const { SUCCESS, ERROR } = require("../../../constants/messages");
const httpStatus = require("../../../constants/httpStatus");

// Get all subjects (admin) or active subjects (student)
exports.getSubjects = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const userRole = req.user?.role;
    
    // Build query
    let query = {};
    
    // Check if user is authenticated and has admin role
    const isAuthenticatedAdmin = req.user && (req.user.role === 'Admin' || req.user.role === 'Employee');
    if (userRole === 'Student') {
      // Students can only see active subjects
      query.status = 'active';
      console.log('🔒 Student access - showing only active subjects');
    } else if (isAuthenticatedAdmin) {
      // Authenticated Admin/Employee can see all subjects or filter by status
      if (status) {
        query.status = status;
        console.log(`🔍 Admin filtering by status: ${status}`);
      } else {
        console.log('👑 Admin access - showing all subjects (active + inactive)');
      }
    } else {
      // Unauthenticated users can only see active subjects
      query.status = 'active';
      console.log('🔒 Unauthenticated access - showing only active subjects');
    }
    
    // Add search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
      ];
    }
    
    // Debug logging (can be removed in production)
    console.log('🔍 Subject query debug:', {
      userRole,
      status,
      search,
      query
    });
    
    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const subjects = await Subject.find(query)
      .populate('createdBy', 'fullName email')
      .sort({ name: 1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Subject.countDocuments(query);
    
    return sendSuccess(res, SUCCESS.SUBJECTS_FETCHED, {
      subjects,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get single subject by ID
exports.getSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const subject = await Subject.findById(id)
      .populate('createdBy', 'fullName email');
    
    if (!subject) {
      throw new ApiError(ERROR.SUBJECT_NOT_FOUND, httpStatus.NOT_FOUND);
    }
    
    return sendSuccess(res, SUCCESS.SUBJECT_FETCHED, subject);
  } catch (error) {
    next(error);
  }
};

// Create new subject (admin only)
exports.createSubject = async (req, res, next) => {
  try {
    const { name, code, status = 'active' } = req.body;
    const createdBy = req.user?.id;
    
    // Check for duplicate name or code
    const existingSubject = await Subject.findOne({
      $or: [{ name }, { code: code.toUpperCase() }]
    });
    
    if (existingSubject) {
      const field = existingSubject.name === name ? 'name' : 'code';
      throw new ApiError(`Subject with this ${field} already exists`, httpStatus.CONFLICT);
    }
    
    const subjectData = {
      name,
      code: code.toUpperCase(),
      status,
      createdBy: createdBy || null
    };
    
    const subject = await Subject.create(subjectData);
    
    const populatedSubject = await Subject.findById(subject._id)
      .populate('createdBy', 'fullName email');
    
    return sendSuccess(res, SUCCESS.SUBJECT_CREATED, populatedSubject, httpStatus.CREATED);
  } catch (error) {
    next(error);
  }
};

// Update subject (admin only)
exports.updateSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    
    // Remove fields that shouldn't be updated
    delete updateData._id;
    delete updateData.createdAt;
    delete updateData.createdBy;
    
    // Check if subject exists
    const existingSubject = await Subject.findById(id);
    if (!existingSubject) {
      throw new ApiError(ERROR.SUBJECT_NOT_FOUND, httpStatus.NOT_FOUND);
    }
    
    // Check for duplicate name or code if they're being updated
    if (updateData.name || updateData.code) {
      const duplicateQuery = { _id: { $ne: id } };
      
      if (updateData.name) {
        duplicateQuery.name = updateData.name;
      }
      if (updateData.code) {
        duplicateQuery.code = updateData.code.toUpperCase();
        updateData.code = updateData.code.toUpperCase();
      }
      
      const duplicateSubject = await Subject.findOne(duplicateQuery);
      if (duplicateSubject) {
        const field = duplicateSubject.name === updateData.name ? 'name' : 'code';
        throw new ApiError(`Subject with this ${field} already exists`, httpStatus.CONFLICT);
      }
    }
    
    const updatedSubject = await Subject.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'fullName email');
    
    return sendSuccess(res, SUCCESS.SUBJECT_UPDATED, updatedSubject);
  } catch (error) {
    next(error);
  }
};

// Delete subject (admin only)
exports.deleteSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const subject = await Subject.findById(id);
    if (!subject) {
      throw new ApiError(ERROR.SUBJECT_NOT_FOUND, httpStatus.NOT_FOUND);
    }
    
    // Check if subject can be deleted (no questions or tests)
    if (!subject.canBeDeleted()) {
      throw new ApiError(
        "Cannot delete subject that has associated questions or tests. Please remove all dependencies first.",
        httpStatus.BAD_REQUEST
      );
    }
    
    await Subject.findByIdAndDelete(id);
    
    return sendSuccess(res, SUCCESS.SUBJECT_DELETED, {
      deletedSubjectId: id,
      deletedSubjectName: subject.name
    });
  } catch (error) {
    next(error);
  }
};

// Get subject statistics
exports.getSubjectStats = async (req, res, next) => {
  try {
    const stats = await Subject.aggregate([
      {
        $group: {
          _id: null,
          totalSubjects: { $sum: 1 },
          activeSubjects: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] }
          },
          inactiveSubjects: {
            $sum: { $cond: [{ $eq: ["$status", "inactive"] }, 1, 0] }
          },
        }
      }
    ]);
    
    const result = stats[0] || {
      totalSubjects: 0,
      activeSubjects: 0,
      inactiveSubjects: 0
    };
    
    return sendSuccess(res, SUCCESS.SUBJECT_STATS_FETCHED, result);
  } catch (error) {
    next(error);
  }
};

// Toggle subject status (admin only)
exports.toggleSubjectStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const subject = await Subject.findById(id);
    if (!subject) {
      throw new ApiError(ERROR.SUBJECT_NOT_FOUND, httpStatus.NOT_FOUND);
    }
    
    const newStatus = subject.status === 'active' ? 'inactive' : 'active';
    const updatedSubject = await Subject.findByIdAndUpdate(
      id,
      { status: newStatus },
      { new: true, runValidators: true }
    ).populate('createdBy', 'fullName email');
    
    return sendSuccess(res, SUCCESS.SUBJECT_STATUS_UPDATED, updatedSubject);
  } catch (error) {
    next(error);
  }
};
