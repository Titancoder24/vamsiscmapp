import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Eye, EyeOff, GraduationCap, Pencil, Trash2 } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import StudentAPI from "@/api/student.api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";

const getStatusClass = (status: string) => {
  switch (status) {
    case "Active":
      return "bg-green-100 text-green-600";
    case "Inactive":
      return "bg-red-100 text-red-600";
    case "Graduated":
      return "bg-blue-100 text-blue-600";
    case "Dropped":
      return "bg-gray-100 text-gray-600";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

const getCourseClass = (course: string) => {
  switch (course) {
    case "UPSC":
      return "bg-indigo-100 text-indigo-600";
    case "UPSC CSE":
      return "bg-purple-100 text-purple-600";
    case "UPSC CDS":
      return "bg-orange-100 text-orange-600";
    case "UPSC NDA":
      return "bg-blue-100 text-blue-600";
    case "UPSC IFS":
      return "bg-teal-100 text-teal-600";
    case "UPSC IES":
      return "bg-cyan-100 text-cyan-600";
    case "UPSC CAPF":
      return "bg-red-100 text-red-600";
    case "UPSC EPFO":
      return "bg-yellow-100 text-yellow-600";
    case "UPSC ISS":
      return "bg-pink-100 text-pink-600";
    case "UPSC Other":
      return "bg-gray-100 text-gray-600";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

const UserManagement = () => {
  const navigate = useNavigate();
  
  const [studentData, setStudentData] = useState({
    fullName: "",
    email: "",
    phone: "",
    batch: "",
    course: "",
    targetYear: "",
    previousAttempts: 0,
    preferredLanguage: "English",
  });
  const [page, setPage] = useState(1);
  const [batchFilter, setBatchFilter] = useState("All");
  const [courseFilter, setCourseFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const perPage = 6;

  const [passwordMode, setPasswordMode] = useState<"auto" | "manual">("auto");
  const [manualPassword, setManualPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<any>(null);
  const [studentToEdit, setStudentToEdit] = useState<any>(null);

  const queryClient = useQueryClient();
  
  // Function to generate random password
  const generatePassword = () => {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    let password = "";
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  // Function to generate studentId
  // const generateStudentId = () => {
  //   const timestamp = Date.now().toString().slice(-6);
  //   const random = Math.random().toString(36).substring(2, 5).toUpperCase();
  //   return `STU${timestamp}${random}`;
  // };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["students"],
    queryFn: () => StudentAPI.getAllStudents(),
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 401) {
        return false;
      }
      return failureCount < 2;
    },
  });
  

  const { mutate: createStudent, isPending: isCreatingStudent } = useMutation({
    mutationFn: StudentAPI.createStudent,
    onSuccess: (response) => {
      toast.success("Student created successfully!");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      handleCancel();
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message || "Failed to create student";
      toast.error(errorMessage);
    },
  });

  const { mutate: updateStudent, isPending: isUpdatingStudent } = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      StudentAPI.updateStudent(id, data),
    onSuccess: () => {
      toast.success("Student updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setIsEditDialogOpen(false);
      setStudentToEdit(null);
      resetStudentData();
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message || "Failed to update student";
      toast.error(errorMessage);
    },
  });

  const { mutate: deleteStudent, isPending: isDeletingStudent } = useMutation({
    mutationFn: StudentAPI.deleteStudent,
    onSuccess: () => {
      toast.success("Student deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setStudentToDelete(null);
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message || "Failed to delete student";
      toast.error(errorMessage);
    },
  });

  const resetStudentData = () => {
    setStudentData({
      fullName: "",
      email: "",
      phone: "",
      batch: "",
      course: "",
      targetYear: "",
      previousAttempts: 0,
      preferredLanguage: "English",
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setStudentData({ 
      ...studentData, 
      [name]: name === "previousAttempts" ? parseInt(value) || 0 : value 
    });
  };

  const handleSelectChange = (field: string, value: string) => {
    setStudentData({ ...studentData, [field]: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (
      !studentData.fullName ||
      !studentData.email ||
      !studentData.phone ||
      !studentData.batch ||
      !studentData.course
    ) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(studentData.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    // Phone validation
    const phoneRegex = /^[0-9]{10,15}$/;
    if (!phoneRegex.test(studentData.phone)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    // Password validation for manual mode
    if (passwordMode === "manual" && !manualPassword) {
      toast.error("Please enter a password");
      return;
    }

    // Prepare student data for API
    const studentPayload = {
      // studentId: generateStudentId(),
      fullName: studentData.fullName,
      email: studentData.email,
      mobile: studentData.phone,
      batch: studentData.batch,
      course: studentData.course,
      targetYear: studentData.targetYear,
      previousAttempts: studentData.previousAttempts,
      preferredLanguage: studentData.preferredLanguage,
      passwordHash: passwordMode === "auto" ? generatePassword() : manualPassword,
      status: "Active",
      autoGeneratedPassword: passwordMode === "auto" ? true : false,
    };

    createStudent(studentPayload);
  };

  const handleCancel = () => {
    resetStudentData();
    setManualPassword("");
    setPasswordMode("auto");
    setShowPassword(false);
    setIsDialogOpen(false);
  };

  const handleEditStudent = (student: any) => {
    setStudentToEdit(student);
    setStudentData({
      fullName: student.fullName,
      email: student.email,
      phone: student.mobile,
      batch: student.batch,
      course: student.course,
      targetYear: student.targetYear,
      previousAttempts: student.previousAttempts,
      preferredLanguage: student.preferredLanguage,
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !studentData.fullName ||
      !studentData.email ||
      !studentData.phone ||
      !studentData.batch ||
      !studentData.course
    ) {
      toast.error("Please fill in all required fields");
      return;
    }

    const studentPayload = {
      fullName: studentData.fullName,
      email: studentData.email,
      mobile: studentData.phone,
      batch: studentData.batch,
      course: studentData.course,
      targetYear: studentData.targetYear,
      previousAttempts: studentData.previousAttempts,
      preferredLanguage: studentData.preferredLanguage,
    };

    updateStudent({ id: studentToEdit._id, data: studentPayload });
  };

  const handleDeleteConfirm = () => {
    if (studentToDelete) {
      deleteStudent(studentToDelete._id);
    }
  };

  // Filter and search logic - handle different response structures
  let studentsData: any[] = [];
  const responseData = data as any;
  if (responseData?.data?.data && Array.isArray(responseData.data.data)) {
    studentsData = responseData.data.data;
  } else if (responseData?.data && Array.isArray(responseData.data)) {
    studentsData = responseData.data;
  } else if (Array.isArray(responseData)) {
    studentsData = responseData;
  }
  
  const filteredData = Array.isArray(studentsData) ? studentsData.filter((student: any) => {
    const matchesBatch = batchFilter === "All" || student.batch === batchFilter;
    const matchesCourse = courseFilter === "All" || student.course === courseFilter;
    const matchesStatus = statusFilter === "All" || student.status === statusFilter;
    const matchesSearch =
      !search ||
      student.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      student.email?.toLowerCase().includes(search.toLowerCase()) ||
      student.studentId?.toLowerCase().includes(search.toLowerCase());

    return matchesBatch && matchesCourse && matchesStatus && matchesSearch;
  }) : [];

  const paginatedData = filteredData.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filteredData.length / perPage);

  // Get unique batches for filter
  const batches = [...new Set(Array.isArray(studentsData) ? studentsData.map((student: any) => student.batch).filter(Boolean) : [])];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading students...</div>
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-red-800 font-medium">Connection Error</h3>
              <p className="text-red-600 text-sm mt-1">
                Unable to load student data. Please check your connection.
              </p>
            </div>
            <Button
              onClick={() => refetch()}
              variant="outline"
              size="sm"
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              Retry
            </Button>
          </div>
        </div>
      )}


      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold">Student Management</h1>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <GraduationCap className="w-4 h-4" />
            <span>Students</span>
          </div>

          {/* API Status */}
          <div className="flex items-center gap-2">
            {!isError && data ? (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Connected
              </span>
            ) : (
              <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full flex items-center gap-1">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                Disconnected
              </span>
            )}
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-purple-600 hover:bg-purple-700 text-white">
              + Add Student
            </Button>
          </DialogTrigger>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <Select value={batchFilter} onValueChange={setBatchFilter}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Filter by batch" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Batches</SelectItem>
            {batches.map((batch) => (
              <SelectItem key={batch} value={batch}>
                {batch}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={courseFilter} onValueChange={setCourseFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by course" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Courses</SelectItem>
            <SelectItem value="UPSC">UPSC (General)</SelectItem>
            <SelectItem value="UPSC CSE">UPSC CSE</SelectItem>
            <SelectItem value="UPSC CDS">UPSC CDS</SelectItem>
            <SelectItem value="UPSC NDA">UPSC NDA</SelectItem>
            <SelectItem value="UPSC IFS">UPSC IFS</SelectItem>
            <SelectItem value="UPSC IES">UPSC IES</SelectItem>
            <SelectItem value="UPSC CAPF">UPSC CAPF</SelectItem>
            <SelectItem value="UPSC EPFO">UPSC EPFO</SelectItem>
            <SelectItem value="UPSC ISS">UPSC ISS</SelectItem>
            <SelectItem value="UPSC Other">UPSC Other</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Status</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Inactive">Inactive</SelectItem>
            <SelectItem value="Graduated">Graduated</SelectItem>
            <SelectItem value="Dropped">Dropped</SelectItem>
          </SelectContent>
        </Select>

        <Input
          placeholder="Search students..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="text-2xl font-bold text-purple-600">{filteredData.length}</div>
          <div className="text-sm text-gray-600">Total Students</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-green-600">
            {filteredData.filter((student: any) => student.status === "Active").length}
          </div>
          <div className="text-sm text-gray-600">Active Students</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-blue-600">
            {filteredData.filter((student: any) => student.course === "UPSC").length}
          </div>
          <div className="text-sm text-gray-600">UPSC (General)</div>
        </Card>
        {/* <Card className="p-4">
          <div className="text-2xl font-bold text-orange-600">
            {filteredData.filter((student: any) => student.previousAttempts === 0).length}
          </div>
          <div className="text-sm text-gray-600">First Attempt</div>
        </Card> */}
      </div>

      {/* Student Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Course & Batch
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Target Year
                </th>
                {/* <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Attempts
                </th> */}
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData.map((student: any) => (
                <tr key={student._id} className="hover:bg-gray-50">
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {student.fullName}
                      </div>
                      <div className="text-sm text-gray-500">{student.email}</div>
                      <div className="text-xs text-gray-400">{student.studentId}</div>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCourseClass(student.course)}`}>
                        {student.course}
                      </span>
                      <div className="text-sm text-gray-500 mt-1">Batch {student.batch}</div>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.targetYear || "Not set"}
                  </td>
                  {/* <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      student.previousAttempts === 0 
                        ? "bg-green-100 text-green-600" 
                        : "bg-yellow-100 text-yellow-600"
                    }`}>
                      {student.previousAttempts === 0 ? "First" : `${student.previousAttempts} prev`}
                    </span>
                  </td> */}
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusClass(student.status)}`}>
                      {student.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/student/${student._id}`)}
                        className="text-blue-600 hover:text-blue-700"
                        title="View Student Details"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditStudent(student)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => setStudentToDelete(student)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Student</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete {student.fullName}? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={handleDeleteConfirm}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {(page - 1) * perPage + 1} to {Math.min(page * perPage, filteredData.length)} of {filteredData.length} students
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Add Student Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <form onSubmit={handleSubmit}>
            <DialogTitle className="text-lg font-semibold mb-4">
              Add New Student
            </DialogTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                name="fullName"
                placeholder="Full Name"
                value={studentData.fullName}
                onChange={handleChange}
                required
              />
              <Input
                name="email"
                type="email"
                placeholder="Email ID"
                value={studentData.email}
                onChange={handleChange}
                required
              />
              <Input
                name="phone"
                placeholder="Mobile Number"
                value={studentData.phone}
                onChange={handleChange}
                required
              />
              <Input
                name="batch"
                placeholder="Batch (e.g., 2024)"
                value={studentData.batch}
                onChange={handleChange}
                required
              />
              <Select 
                value={studentData.course} 
                onValueChange={(value) => handleSelectChange("course", value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPSC">UPSC (General)</SelectItem>
                  <SelectItem value="UPSC CSE">UPSC CSE</SelectItem>
                  <SelectItem value="UPSC CDS">UPSC CDS</SelectItem>
                  <SelectItem value="UPSC NDA">UPSC NDA</SelectItem>
                  <SelectItem value="UPSC IFS">UPSC IFS</SelectItem>
                  <SelectItem value="UPSC IES">UPSC IES</SelectItem>
                  <SelectItem value="UPSC CAPF">UPSC CAPF</SelectItem>
                  <SelectItem value="UPSC EPFO">UPSC EPFO</SelectItem>
                  <SelectItem value="UPSC ISS">UPSC ISS</SelectItem>
                  <SelectItem value="UPSC Other">UPSC Other</SelectItem>
                </SelectContent>
              </Select>
              <Input
                name="targetYear"
                placeholder="Target Year (e.g., 2025)"
                value={studentData.targetYear}
                onChange={handleChange}
              />
              <Input
                name="previousAttempts"
                type="number"
                placeholder="Previous Attempts"
                value={studentData.previousAttempts}
                onChange={handleChange}
                min="0"
                max="10"
              />
              <Select 
                value={studentData.preferredLanguage} 
                onValueChange={(value) => handleSelectChange("preferredLanguage", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Preferred Language" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="English">English</SelectItem>
                  <SelectItem value="Hindi">Hindi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Password Section */}
            <div className="mt-6 border-t pt-4">
              <h3 className="text-sm font-medium mb-3 text-gray-700">
                Password Settings
              </h3>
              <div className="space-y-3">
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="passwordMode"
                      value="auto"
                      checked={passwordMode === "auto"}
                      onChange={(e) => setPasswordMode(e.target.value as "auto" | "manual")}
                    />
                    <span className="text-sm">Auto-generate password</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="passwordMode"
                      value="manual"
                      checked={passwordMode === "manual"}
                      onChange={(e) => setPasswordMode(e.target.value as "auto" | "manual")}
                    />
                    <span className="text-sm">Set manual password</span>
                  </label>
                </div>

                {passwordMode === "manual" && (
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter password"
                      value={manualPassword}
                      onChange={(e) => setManualPassword(e.target.value)}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-6">
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreatingStudent}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {isCreatingStudent ? "Adding Student..." : "Add Student"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Student Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <form onSubmit={handleUpdateSubmit}>
            <DialogTitle className="text-lg font-semibold mb-4">
              Edit Student
            </DialogTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                name="fullName"
                placeholder="Full Name"
                value={studentData.fullName}
                onChange={handleChange}
                required
              />
              <Input
                name="email"
                type="email"
                placeholder="Email ID"
                value={studentData.email}
                onChange={handleChange}
                required
              />
              <Input
                name="phone"
                placeholder="Mobile Number"
                value={studentData.phone}
                onChange={handleChange}
                required
              />
              <Input
                name="batch"
                placeholder="Batch (e.g., 2024)"
                value={studentData.batch}
                onChange={handleChange}
                required
              />
              <Select 
                value={studentData.course} 
                onValueChange={(value) => handleSelectChange("course", value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPSC">UPSC (General)</SelectItem>
                  <SelectItem value="UPSC CSE">UPSC CSE</SelectItem>
                  <SelectItem value="UPSC CDS">UPSC CDS</SelectItem>
                  <SelectItem value="UPSC NDA">UPSC NDA</SelectItem>
                  <SelectItem value="UPSC IFS">UPSC IFS</SelectItem>
                  <SelectItem value="UPSC IES">UPSC IES</SelectItem>
                  <SelectItem value="UPSC CAPF">UPSC CAPF</SelectItem>
                  <SelectItem value="UPSC EPFO">UPSC EPFO</SelectItem>
                  <SelectItem value="UPSC ISS">UPSC ISS</SelectItem>
                  <SelectItem value="UPSC Other">UPSC Other</SelectItem>
                </SelectContent>
              </Select>
              <Input
                name="targetYear"
                placeholder="Target Year (e.g., 2025)"
                value={studentData.targetYear}
                onChange={handleChange}
              />
              <Input
                name="previousAttempts"
                type="number"
                placeholder="Previous Attempts"
                value={studentData.previousAttempts}
                onChange={handleChange}
                min="0"
                max="10"
              />
              <Select 
                value={studentData.preferredLanguage} 
                onValueChange={(value) => handleSelectChange("preferredLanguage", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Preferred Language" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="English">English</SelectItem>
                  <SelectItem value="Hindi">Hindi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-4 mt-6">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdatingStudent}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {isUpdatingStudent ? "Updating..." : "Update Student"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserManagement;