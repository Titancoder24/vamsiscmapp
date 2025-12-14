const Student = require("../../../models/student.model");
const { ApiError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");

class StudentService {
  // Get all students
  static async getAllStudents() {
    return await Student.find()
      .select('-passwordHash') // Exclude password hash
      .sort({ createdAt: -1 });
  }

  // Get student by ID
  static async getStudentById(id) {
    const student = await Student.findById(id).select('-passwordHash');
    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }
    return student;
  }

  // Get student by email
  static async getStudentByEmail(email) {
    return await Student.findOne({ email }).select('-passwordHash');
  }

  // Get student by studentId
  static async getStudentByStudentId(studentId) {
    return await Student.findOne({ studentId }).select('-passwordHash');
  }

  // Create new student
  // static async createStudent(studentData) {
  //   // Check if student already exists
  //   const existingStudent = await Student.findOne({ 
  //     $or: [{ email: studentData.email }, { studentId: studentData.studentId }] 
  //   });
    
  //   if (existingStudent) {
  //     const field = existingStudent.email === studentData.email ? 'email' : 'studentId';
  //     throw new ApiError(`Student with this ${field} already exists`, httpStatus.CONFLICT);
  //   }

  //   const student = new Student(studentData);
  //   return await student.save();
  // }

  // backend/src/api/v1/services/student.service.js
static async createStudent(studentData) {
  // Never trust client-provided IDs
  delete studentData.studentId;

  // Check if student already exists by email
  const existingStudent = await Student.findOne({ email: studentData.email });
  if (existingStudent) {
    throw new ApiError(`Student with this email already exists`, httpStatus.CONFLICT);
  }

  const student = new Student(studentData);

  // Optional: small retry loop if duplicate key on studentId
  for (let i = 0; i < 3; i++) {
    try {
      return await student.save();
    } catch (err) {
      if (err?.code === 11000 && err?.keyPattern?.studentId) {
        // regenerate a new studentId and retry
        student.studentId = undefined;
        continue;
      }
      throw err;
    }
  }
  throw new ApiError("Failed to create student due to ID collision", httpStatus.CONFLICT);
}

  // Update student
  static async updateStudent(id, updateData) {
    // Remove fields that shouldn't be updated
    delete updateData._id;
    delete updateData.studentId;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const student = await Student.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }
    
    return student;
  }

  // Delete student
  static async deleteStudent(id) {
    const student = await Student.findById(id);
    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }
    
    await Student.findByIdAndDelete(id);
    return { 
      deletedStudentId: id,
      deletedStudentName: student.fullName 
    };
  }

  // Get students by batch
  static async getStudentsByBatch(batch) {
    return await Student.find({ batch })
      .select('-passwordHash')
      .sort({ fullName: 1 });
  }

  // Get students by course
  static async getStudentsByCourse(course) {
    return await Student.find({ course })
      .select('-passwordHash')
      .sort({ fullName: 1 });
  }

  // Get students with filters
  static async getStudentsWithFilters(filters) {
    const query = {};
    
    if (filters.batch) query.batch = filters.batch;
    if (filters.course) query.course = filters.course;
    if (filters.status) query.status = filters.status;
    if (filters.search) {
      query.$or = [
        { fullName: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } },
        { studentId: { $regex: filters.search, $options: 'i' } }
      ];
    }

    return await Student.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 });
  }

  // Update student status
  static async updateStudentStatus(id, status) {
    const student = await Student.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }
    
    return student;
  }
}

module.exports = StudentService;
