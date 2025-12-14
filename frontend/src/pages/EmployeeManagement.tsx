import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card } from "@/components/ui/card";
import { Pencil, Trash2, Eye, EyeOff, Check, Clipboard } from "lucide-react";

import {
  Dialog,
  DialogDescription,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { DialogClose } from "@/components/ui/dialog";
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
import UserAPI from "@/api/user.api";
import { useQuery } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";

const getRoleClass = (role: string) => {
  switch (role) {
    case "Admin":
      return "bg-red-100 text-red-600";
    case "Employee":
      return "bg-blue-100 text-blue-600";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

const getStatusClass = (status: string) => {
  switch (status) {
    case "Active":
      return "bg-green-100 text-green-600";
    case "Inactive":
      return "bg-red-100 text-red-600";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

const EmployeeManagement = () => {
  const [userData, setUserData] = useState({
    fullName: "",
    email: "",
    phone: "",
    role: "",
  });
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState("All");
  const [search, setSearch] = useState("");
  const perPage = 6;

  const [passwordMode, setPasswordMode] = useState<"auto" | "manual">("auto");
  const [manualPassword, setManualPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [userToEdit, setUserToEdit] = useState<any>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<{
    [userId: string]: boolean;
  }>({});
  const [copied, setCopied] = useState(false);

  const [viewedEmail, setViewedEmail] = useState<string | null>(null);
  const [viewedPassword, setViewedPassword] = useState<string | null>(null);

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

  // Function to generate userId
  const generateUserId = () => {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `emp${timestamp}${random}`;
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["users"],
    queryFn: UserAPI.getAllUsers,
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 401) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const { mutate: createUser, isPending: isCreatingUser } = useMutation({
    mutationFn: UserAPI.createUser,
    onSuccess: (response) => {
      toast.success("Employee created successfully!");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      handleCancel();
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message || "Failed to create employee";
      toast.error(errorMessage);
    },
  });

  const { mutate: updateUser, isPending: isUpdatingUser } = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      UserAPI.updateUser(id, data),
    onSuccess: () => {
      toast.success("Employee updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setIsEditDialogOpen(false);
      setUserToEdit(null);
      setUserData({
        fullName: "",
        email: "",
        phone: "",
        role: "",
      });
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message || "Failed to update employee";
      toast.error(errorMessage);
    },
  });

  const { mutate: deleteUser, isPending: isDeletingUser } = useMutation({
    mutationFn: UserAPI.deleteUser,
    onSuccess: () => {
      toast.success("Employee deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setUserToDelete(null);
    },
    onError: (error: any) => {
      const errorMessage =
        error?.response?.data?.message || "Failed to delete employee";
      toast.error(errorMessage);
    },
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUserData({ ...userData, [e.target.name]: e.target.value });
  };

  const handleRoleChange = (value: string) => {
    setUserData({
      ...userData,
      role: value,
    });
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (
      !userData.fullName ||
      !userData.email ||
      !userData.phone ||
      !userData.role
    ) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    // Phone validation
    const phoneRegex = /^\+?[\d\s-()]+$/;
    if (!phoneRegex.test(userData.phone)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    // Password validation for manual mode
    if (passwordMode === "manual" && !manualPassword) {
      toast.error("Please enter a password");
      return;
    }

    // Prepare user data for API
    const userPayload = {
      userId: generateUserId(),
      fullName: userData.fullName,
      email: userData.email,
      mobile: userData.phone,
      role: userData.role,
      passwordHash:
        passwordMode === "auto" ? generatePassword() : manualPassword,
      status: "Active",
      autoGeneratedPassword: passwordMode === "auto" ? true : false,
    };

    createUser(userPayload);
  };

  const handleCancel = () => {
    // Reset form
    setUserData({
      fullName: "",
      email: "",
      phone: "",
      role: "",
    });
    setManualPassword("");
    setPasswordMode("auto");
    setShowPassword(false);

    // Close dialog
    setIsDialogOpen(false);
  };

  const handleEditUser = (user: any) => {
    setUserToEdit(user);
    setUserData({
      fullName: user.fullName,
      email: user.email,
      phone: user.mobile,
      role: user.role,
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !userData.fullName ||
      !userData.email ||
      !userData.phone ||
      !userData.role
    ) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Prepare user data for API
    const userPayload = {
      fullName: userData.fullName,
      email: userData.email,
      mobile: userData.phone,
      role: userData.role,
    };

    updateUser({ id: userToEdit._id, data: userPayload });
  };

  const handleUpdateCancel = () => {
    setUserData({
      fullName: "",
      email: "",
      phone: "",
      role: "",
    });
    setIsEditDialogOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (userToDelete) {
      deleteUser(userToDelete._id);
    }
  };

  // Filter and search logic - Fix data structure access
  const usersData = data?.data?.data || data?.data || [];
  const filteredData = Array.isArray(usersData) ? usersData.filter((user: any) => {
    const matchesRole = roleFilter === "All" || user.role === roleFilter;
    const matchesSearch =
      !search ||
      user.fullName.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      user.userId.toLowerCase().includes(search.toLowerCase());

    return matchesRole && matchesSearch;
  }) : [];

  const paginatedData = filteredData.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filteredData.length / perPage);


  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading employees...</div>
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-red-800 font-medium">Connection Error</h3>
              <p className="text-red-600 text-sm mt-1">
                Unable to load employee data. Please check your connection.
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
          <h1 className="text-2xl font-semibold">Employee Management</h1>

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
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              + Add Employee
            </Button>
          </DialogTrigger>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Roles</SelectItem>
            <SelectItem value="Admin">Admin</SelectItem>
            <SelectItem value="Employee">Employee</SelectItem>
          </SelectContent>
        </Select>

        <Input
          placeholder="Search employees..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="p-4">
          <div className="text-2xl font-bold text-blue-600">{filteredData.length}</div>
          <div className="text-sm text-gray-600">Total Employees</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-green-600">
            {filteredData.filter((user: any) => user.status === "Active").length}
          </div>
          <div className="text-sm text-gray-600">Active Employees</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-red-600">
            {filteredData.filter((user: any) => user.role === "Admin").length}
          </div>
          <div className="text-sm text-gray-600">Administrators</div>
        </Card>
      </div>

      {/* Employee Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData.map((user: any) => (
                <tr key={user._id} className="hover:bg-gray-50">
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {user.fullName}
                      </div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                      <div className="text-xs text-gray-400">{user.userId}</div>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleClass(user.role)}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusClass(user.status)}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditUser(user)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => setUserToDelete(user)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Employee</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete {user.fullName}? This action cannot be undone.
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
              Showing {(page - 1) * perPage + 1} to {Math.min(page * perPage, filteredData.length)} of {filteredData.length} employees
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

      {/* Add Employee Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <form onSubmit={handleSubmit}>
            <DialogTitle className="text-lg font-semibold mb-4">
              Add New Employee
            </DialogTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                name="fullName"
                placeholder="Full Name"
                value={userData.fullName}
                onChange={handleChange}
                required
              />
              <Input
                name="email"
                type="email"
                placeholder="Email ID"
                value={userData.email}
                onChange={handleChange}
                required
              />
              <Input
                name="phone"
                placeholder="Mobile Number"
                value={userData.phone}
                onChange={handleChange}
                required
              />
              <Select value={userData.role} onValueChange={handleRoleChange} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Employee">Employee</SelectItem>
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
                disabled={isCreatingUser}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isCreatingUser ? "Adding Employee..." : "Add Employee"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Employee Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <form onSubmit={handleUpdateSubmit}>
            <DialogTitle className="text-lg font-semibold mb-4">
              Edit Employee
            </DialogTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                name="fullName"
                placeholder="Full Name"
                value={userData.fullName}
                onChange={handleChange}
                required
              />
              <Input
                name="email"
                type="email"
                placeholder="Email ID"
                value={userData.email}
                onChange={handleChange}
                required
              />
              <Input
                name="phone"
                placeholder="Mobile Number"
                value={userData.phone}
                onChange={handleChange}
                required
              />
              <Select value={userData.role} onValueChange={handleRoleChange} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Employee">Employee</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-4 mt-6">
              <Button type="button" variant="outline" onClick={handleUpdateCancel}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdatingUser}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isUpdatingUser ? "Updating..." : "Update Employee"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmployeeManagement;
