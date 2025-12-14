import axiosInstance from "./axiosInstance";

const TestAPI = {
  // Get all tests (admin/employee view)
  getAllTests: async (filters?: {
    // subject?: string;
    difficulty?: string;
    status?: string;
    search?: string;
    createdBy?: string;
  }) => {
    const params = new URLSearchParams();
    // if (filters?.subject) params.append('subject', filters.subject);
    if (filters?.difficulty) params.append('difficulty', filters.difficulty);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.createdBy) params.append('createdBy', filters.createdBy);
    
    const queryString = params.toString();
    const url = queryString ? `/tests?${queryString}` : '/tests';
    
    return await axiosInstance.get(url);
  },

  // Get tests created by current user
  getMyTests: async () => await axiosInstance.get("/tests/my-tests"),

  // Get test by ID
  getTestById: async (id: string) => await axiosInstance.get(`/tests/${id}`),

  // Create new test
  createTest: async (testData: {
    title: string;
    description?: string;
    // subject: string;
    difficulty: string;
    duration: number;
    questions: string[]; // Array of question IDs
    testType?: string;
    isPublic?: boolean;
    maxAttempts?: number;
    showResultImmediately?: boolean;
    allowReview?: boolean;
    allowBacktrack?: boolean;
  }) => await axiosInstance.post("/tests", testData),

  // Update test
  updateTest: async (id: string, testData: any) => 
    await axiosInstance.put(`/tests/${id}`, testData),

  // Delete test
  deleteTest: async (id: string) => await axiosInstance.delete(`/tests/${id}`),

  // Publish test
  publishTest: async (id: string) => 
    await axiosInstance.patch(`/tests/${id}/publish`),

  // Get test statistics
  getTestStats: async () => await axiosInstance.get("/tests/stats"),
};

export default TestAPI;
