import axiosInstance from "./axiosInstance";

const QuestionAPI = {
  // Generate MCQ from text content
  generateMCQFromText: async (data: {
    // subject: string;
    topic: string;
    difficulty?: string;
    numQuestions?: number;
    sourceContent: string;
    includeCurrentAffairs?: boolean;
    singleCorrectOnly?: boolean;
    avoidDuplicate?: boolean;
  }) => await axiosInstance.post("/questions/generate/text", data),

  // Generate MCQ from uploaded file
  generateMCQFromFile: async (formData: FormData) => 
    await axiosInstance.post("/questions/generate/file", formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  // Get all questions with filters (role-based access)
  getAllQuestions: async (filters?: {
    // subject?: string;
    topic?: string;
    difficulty?: string;
    type?: string;
    status?: string;
    search?: string;
    isValidated?: boolean;
    tags?: string;
    generatedBy?: string;
  }) => {
    const params = new URLSearchParams();
    // if (filters?.subject) params.append('subject', filters.subject);
    if (filters?.topic) params.append('topic', filters.topic);
    if (filters?.difficulty) params.append('difficulty', filters.difficulty);
    if (filters?.type) params.append('type', filters.type);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.tags) params.append('tags', filters.tags);
    if (filters?.generatedBy) params.append('generatedBy', filters.generatedBy);
    if (filters?.isValidated !== undefined) params.append('isValidated', String(filters.isValidated));
    
    const queryString = params.toString();
    const url = queryString ? `/questions?${queryString}` : '/questions';
    
    return await axiosInstance.get(url);
  },

  // Get ALL questions for admin (including student-generated ones)
  getAllQuestionsForAdmin: async (filters?: {
    // subject?: string;
    topic?: string;
    difficulty?: string;
    type?: string;
    status?: string;
    search?: string;
    isValidated?: boolean;
    tags?: string;
    generatedBy?: string;
    generatedByModel?: 'Student' | 'User';
    sourceFile?: string;
  }) => {
    const params = new URLSearchParams();
    // if (filters?.subject) params.append('subject', filters.subject);
    if (filters?.topic) params.append('topic', filters.topic);
    if (filters?.difficulty) params.append('difficulty', filters.difficulty);
    if (filters?.type) params.append('type', filters.type);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.tags) params.append('tags', filters.tags);
    if (filters?.generatedBy) params.append('generatedBy', filters.generatedBy);
    if (filters?.generatedByModel) params.append('generatedByModel', filters.generatedByModel);
    if (filters?.sourceFile) params.append('sourceFile', filters.sourceFile);
    if (filters?.isValidated !== undefined) params.append('isValidated', String(filters.isValidated));
    
    const queryString = params.toString();
    const url = queryString ? `/questions/admin/all?${queryString}` : '/questions/admin/all';
    
    return await axiosInstance.get(url);
  },

  // Get questions created by current user
  getMyQuestions: async (filters?: any) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.keys(filters).forEach(key => {
        if (filters[key] !== undefined && filters[key] !== '') {
          params.append(key, String(filters[key]));
        }
      });
    }
    
    const queryString = params.toString();
    const url = queryString ? `/questions/my-questions?${queryString}` : '/questions/my-questions';
    
    return await axiosInstance.get(url);
  },

  // Get question by ID
  getQuestionById: async (id: string) => 
    await axiosInstance.get(`/questions/${id}`),

  // Create manual question
  createQuestion: async (data: {
    questionText: string;
    type: string;
    // subject: string;
    topic: string;
    difficulty?: string;
    options?: Array<{ text: string; isCorrect: boolean }>;
    correctAnswer?: string;
    explanation?: string;
    tags?: string[];
    marks?: number;
  }) => await axiosInstance.post("/questions", data),

  // Update question
  updateQuestion: async (id: string, data: any) => 
    await axiosInstance.put(`/questions/${id}`, data),

  // Delete question
  deleteQuestion: async (id: string) => 
    await axiosInstance.delete(`/questions/${id}`),

  // Validate question (Admin only)
  validateQuestion: async (id: string, isValid: boolean, notes?: string) => 
    await axiosInstance.patch(`/questions/${id}/validate`, { isValid, notes }),

  // Get questions for test creation
  getQuestionsForTest: async (criteria: {
    // subject: string;
    topics?: string[];
    difficulty?: string;
    count?: number;
    excludeQuestions?: string[];
  }) => await axiosInstance.post("/questions/for-test", criteria),

  // Bulk update questions
  bulkUpdateQuestions: async (questionIds: string[], updateData: any) => 
    await axiosInstance.patch("/questions/bulk-update", { questionIds, updateData }),

  // Get question statistics
  getQuestionStats: async (userId?: string) => {
    const params = userId ? `?userId=${userId}` : '';
    return await axiosInstance.get(`/questions/stats${params}`);
  },

  // Get all files that have questions
  getFilesWithQuestions: async () => {
    return await axiosInstance.get('/questions/files');
  },

  // Generate presigned URL for viewing S3 files
  generatePresignedUrl: async (s3Url: string) => {
    const response = await axiosInstance.post('/files/presigned-url', { s3Url });
    return response.data?.data?.presignedUrl || response.data?.presignedUrl;
  },
};

export default QuestionAPI;
