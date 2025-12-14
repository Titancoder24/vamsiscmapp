// API service for database operations - Aligned with backend
import type { GeneratedMCQ, NewsGist, RSSFeedItem } from '../types/news';
import { clearAuthData, getStoredToken, isTokenExpired } from '../utils/tokenUtils';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1";

// Study Plan Types
export interface StudyPlanData {
  planName: string;
  startDate: string;
  targetExamDate: string;
  examType: string;
  currentStage: string;
  dailyStudyHours: number;
  morningStudyHours: number;
  eveningStudyHours: number;
  studyHoursStartTime?: string;
  studyTimeSlots?: string;
  studyTimeSlotsData?: string;
  studyPattern: string;
  weeklyOffDays: string;
  // MCQ Generation Schedule
  mcqFrequency?: string;
  mcqCount?: number;
  mcqTime?: string;
  mcqDays?: string[];
  // Answer Writing Schedule
  answerWritingFrequency?: string;
  answerWritingCount?: number;
  answerWritingTime?: string;
  answerWritingDays?: string[];
  selectedSubjects: string[];
  selectedTopics: number;
  subjectPriorities: Record<string, string>;
  subjectTopics: Record<string, string[]>;
  manualTopics?: string;
  revisionCycles: string;
  revisionStrategy: string;
  mockTestFrequency: string;
  prelimsTargetScore?: string;
  mainsTargetScore?: string;
  studyResources: string[];
  mainGoals?: string;
  additionalNotes?: string;
}

export interface StudyPlan extends StudyPlanData {
  _id: string;
  planId: string;
  student: string;
  status: string;
  isActive: boolean;
  planDuration?: number;
  weeklyStudyHours?: number;
  createdAt?: string;
  updatedAt?: string;
}

interface MCQ {
  _id?: string;
  questionId?: string;
  questionText: string;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  // subject: string;
  topic: string;
  difficulty: string;
  language?: 'English' | 'Hindi' | 'Bilingual' | 'Other'; // Add language field
  explanation?: string;
  generatedBy: string;
  createdAt?: string;
  type: "MCQ";
  marks?: number;
  tags?: string[];
  sourceType?: string;
  sourceContent?: string;
  generationMethod?: string;
  isCurrentAffairs?: boolean;
  status?: string;
}

interface MCQFile {
  _id: string;
  // subject: string;
  topic: string;
  difficulty: string;
  language?: 'English' | 'Hindi' | 'Bilingual' | 'Other'; // Add language field
  duration: number;
  generatedBy: string;
  questionId: string;
  sourceType: string;
  sourceContent: string;
  status: string;
  number: number;
  questionText: string;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  explanation: string;
  createdAt: string;
  type: "MCQ";
}

interface Test {
  _id?: string;
  testId?: string;
  title: string;
  aiGeneratedTitle?: string;
  description?: string;
  // subject: string;
  difficulty: string;
  duration: number; // in minutes
  questions: Array<{
    question: MCQ | MCQFile;
    order: number;
    marks: number;
  }>;
  sourceType?: string;
  uploadedFileInfo?: {
    name: string;
    url: string;
  };
  totalQuestions: number;
  totalMarks: number;
  createdBy: string;
  createdAt?: string;
  status: "Draft" | "Published" | "Active" | "Completed" | "Archived";
  isPublic: boolean;
}

interface TestAttempt {
  _id?: string;
  attemptId?: string;
  test: string;
  student: string;
  answers: { [questionIndex: number]: number };
  markedForReview: number[];
  startTime: string;
  endTime?: string;
  submittedAt?: string;
  totalMarksObtained: number;
  totalMarksPossible: number;
  percentage: number;
  score: number;
  totalQuestions?: number;
  correctAnswers: number;
  incorrectAnswers: number;
  skippedQuestions: number;
  totalTimeSpent: number;
  status: "In Progress" | "Completed" | "Submitted" | "Timeout" | "Abandoned";
}

interface DetailedResult {
  questionIndex: number;
  question: string;
  userAnswer?: number;
  correctAnswer: number;
  isCorrect: boolean;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  topic: string;
  difficulty: string;
  explanation: string;
}

interface TestResult {
  id?: string;
  attemptId: string;
  testId: string;
  testTitle: string;
  userId: string;
  score: number;
  percentage: number;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unattempted: number;
  timeTaken: number; // in seconds
  detailedResults: DetailedResult[];
  completedAt: string;
}

interface AnswerEvaluation {
  _id?: string;
  evaluationId?: string;
  language: string;
  questionMarks?: number;
  difficulty: string;
  question?: string;
  subject: string;
  topic: string;
  answerText?: string;
  answerFile?: string;
  answerType: "Text" | "File";
  overallScore: number;
  overallScoreMax: number;
  detailedAnalysis: {
    content: { label: string; score: number; max: number };
    structure: { label: string; score: number; max: number };
    examples: { label: string; score: number; max: number };
    analysis: { label: string; score: number; max: number };
    grammar: { label: string; score: number; max: number };
  };
  feedback: {
    strengths: string[];
    improvements: string[];
  };
  aiSuggestions: string[];
  modelAnswer?: string;
  status: "Processing" | "Completed" | "Failed";
  createdAt?: string;
  fileProcessing?: {
    originalFileName?: string;
    fileSize?: number;
    extractedText?: string;
    processingStatus?: "Pending" | "Processing" | "Completed" | "Failed";
    imagePreviews?: string[];
  };
  progress?: {
    jobId: string;
    status: string;
    progress: number;
    step: string;
  };
  // Direct properties from backend response
  fileAnalysis?: {
    totalQuestionsFound: number;
    questionsIdentified: Array<{
      questionNumber: number;
      questionText: string;
      answerText: string;
      pageReference: string;
      isNumbered: boolean;
    }>;
    evaluationMode: string;
  };
  scorecard?: {
    introduction: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      questionSpecificFeedback: string;
    };
    body: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      questionSpecificFeedback: string;
    };
    conclusion: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      questionSpecificFeedback: string;
    };
    presentation: {
      score: number;
      maxScore: number;
      feedback: string;
    };
    total: number;
    grade: string;
  };
  improvementPlan?: {
    overallPerformance?: {
      grade: string;
      summary: string;
    };
    keyStrengths?: string[];
    primaryWeaknesses?: string[];
    paperSpecificGaps?: string[];
    immediateActions?: Array<{
      priority: string;
      action: string;
      impact: string;
      resources: string;
    }>;
    practiceAreas?: string[];
    studyRecommendations?: string[];
  };
  aiImprovedAnswer?: {
    introduction: string;
    body: string;
    conclusion: string;
    keyImprovements: string[];
    wordCount: string;
    structure: string;
    examples: string[];
    analysis: string;
  };
  evaluationMode?: string;
  enhancedFeatures?: {
    frontendPaperSelection: boolean;
    paperSpecificEvaluation: boolean;
    randomizedApiRotation: boolean;
    enhancedValidation: boolean;
    paperSpecificFeedback: boolean;
    pointBasedAnnotations: boolean;
    exampleTextSupport: boolean;
    multilingualSupport: boolean;
    multiQuestionSupport: boolean;
    nonNumberedQuestionSupport: boolean;
  };
  rawAIResponseText?: string;
  responseLength?: number;

  completeAIResponse?: {
    paperSelection?: {
      selectedPaper: string;
      selectedMarks: number;
      evaluationMode: string;
      language: string;
    };
    scorecard?: {
      [key: string]: {
        score: number;
        maxScore: number;
        feedback: string;
        strengths?: string[];
        weaknesses?: Array<{ deficiency: string; example: string }> | string[];
        suggestedApproach?: string;
        areasToImprove?: Array<{
          issue: string;
          suggestedApproach: string;
        }>;
      };
    };
    improvementPlan?: {
      overallPerformance?: {
        grade: string;
        summary: string;
      };
      primaryWeaknesses?: string[];
      immediateActions?: Array<{
        priority: string;
        action: string;
        impact: string;
        resources: string;
      }>;
      studyRecommendations?: string[];
      practiceAreas?: string[];
    };
    criticalNote?: string;
    subPartAnalysis?: Array<{
      statement: string;
      score: number;
      maxScore: number;
      pageNumber?: number;
      detailedFeedback?: string;
    }>;
    performanceSummary?: string;
    criticalWeaknesses?: string[];
    aiImprovedAnswer?: {
      introduction: string;
      body: string;
      conclusion: string;
      keyImprovements: string[];
      wordCount: string;
      structure: string;
      examples: string[];
      analysis: string;
    };
  };
  
  // New detailed fields saved to database
  scorecardAnalysis?: {
    introduction?: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      paperSpecificFeedback: any;
    };
    body?: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      subPartScores: any[];
      paperSpecificFeedback: any;
    };
    conclusion?: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      paperSpecificFeedback: any;
    };
    presentation?: {
      score: number;
      maxScore: number;
      feedback: string;
    };
    total?: number;
    grade?: string;
  };
  
  performanceSummary?: string;
  criticalWeaknesses?: string[];
  subPartAnalysis?: Array<{
    statement: string;
    score: number;
    maxScore: number;
    pageNumber?: number;
    detailedFeedback?: string;
  }>;
  paperSelection?: {
    selectedPaper: string;
    selectedMarks: number;
    evaluationMode: string;
    language: string;
  };
}

class APIService {
  private logoutCallback?: () => void;

  /**
   * Set logout callback to be called when token expires
   */
  setLogoutCallback(callback: () => void) {
    this.logoutCallback = callback;
  }

  /**
   * Handle automatic logout when token is expired
   */
  private handleTokenExpiration() {
    clearAuthData();
    
    if (this.logoutCallback) {
      this.logoutCallback();
    } else {
      // Fallback: redirect to login page
      window.location.href = '/?fromLogout=true&reason=tokenExpired';
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = getStoredToken();

    // Check if token is expired before making request
    if (token && isTokenExpired(token)) {
      this.handleTokenExpiration();
      throw new Error('Token expired. Please login again.');
    }

    // Don't set Content-Type for FormData - let the browser set it automatically
    const isFormData = options.body instanceof FormData;
    
    const config: RequestInit = {
      headers: {
        ...(!isFormData && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

      // Handle 401 Unauthorized responses (token expired on server)
      if (response.status === 401) {
        this.handleTokenExpiration();
        throw new Error('Authentication failed. Please login again.');
      }

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ message: "Request failed" }));
        console.error("❌ API Error Response:", errorData);
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
      }

      const data = await response.json();
      return data.data || data; // Backend returns { success: true, message: string, data: T }
    } catch (error) {
      console.error("💥 API request failed:", error);

      // Check if it's a network error (backend not running)
      if (error instanceof TypeError && error.message.includes("fetch")) {
        console.warn(
          "Backend server appears to be offline. Using mock data for development."
        );
        throw new Error(
          "Backend server is not running. Please start the backend server or use mock data."
        );
      }

      throw error;
    }
  }

  // MCQ Operations
  async generateMCQs(data: {
    prompt?: string;
    file?: File;
    // subject: string;
    topic: string;
    difficulty: string;
    numQuestions: number;
    includeCurrentAffairs: boolean;
    singleCorrectOnly: boolean;
    avoidDuplicate: boolean;
    language: "English" | "Hindi";
  }): Promise<{ questions: MCQ[]; count: number }> {
    try {
        // Handle text prompt
        const response = await this.request<{
          questions: MCQ[];
          count: number;
        }>("/questions/generate/text", {
          method: "POST",
          body: JSON.stringify({
            // subject: data.subject,
            topic: data.topic,
            difficulty: data.difficulty,
            numQuestions: data.numQuestions,
            sourceContent: data.prompt,
            includeCurrentAffairs: data.includeCurrentAffairs,
            singleCorrectOnly: data.singleCorrectOnly,
            avoidDuplicate: data.avoidDuplicate,
            language: data.language,
          }),
        });

        return { questions: response.questions, count: response.count };
    } catch (error) {
      console.error("MCQ generation failed:", error);

      // Provide specific error messages based on the error type
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new Error(
          "Unable to connect to the server. Please check your internet connection and try again."
        );
      }

      if (error instanceof Error) {
        throw new Error(`MCQ generation failed: ${error.message}`);
      }

      throw new Error(
        "MCQ generation failed due to an unexpected error. Please try again later."
      );
    }
  }

  async generateMCQsFromFile(
    formData: FormData
  ): Promise<{ 
    questions: MCQFile[]; 
    count: number; 
    s3Url?: string;
    pageImages?: Array<{
      pageNumber: number;
      imageUrl: string;
      language: string;
      questionsFound: number;
    }>;
    pdfFileId?: string;
  }> {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const token = user.token;

      const response = await fetch(`${API_BASE_URL}/questions/generate/file`, {
        method: "POST",
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `Upload failed: ${response.status}`
        );
      }

      const data = await response.json();
      return {
        questions: data.data.questions || [],
        count: data.data.questions?.length || 0,
        s3Url: data.data.s3Url,
        pageImages: data.data.pageImages || [],
        pdfFileId: data.data.pdfFileId,
      };
    } catch (error) {
      console.error("File upload API error:", error);
      throw error;
    }
  }

  // Get page images for a specific file
  async getPageImages(s3Url: string, language: string = 'English'): Promise<{
    pageImages: Array<{
      pageNumber: number;
      imageUrl: string;
      language: string;
      questionsFound: number;
    }>;
    totalPages: number;
  }> {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const token = user.token;

      const response = await fetch(
        `${API_BASE_URL}/questions/page-images?s3Url=${encodeURIComponent(s3Url)}&language=${encodeURIComponent(language)}`,
        {
          method: "GET",
          headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `Failed to fetch page images: ${response.status}`
        );
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error("Get page images API error:", error);
      throw error;
    }
  }

  async saveMCQs(
    questions: MCQ[]
  ): Promise<{ success: boolean; savedCount: number }> {
    // MCQs are automatically saved when generated, so this is just a success response
    // The backend saves questions during generation, no additional API call needed
    return { success: true, savedCount: questions.length };
  }

  async getUserMCQs(): Promise<MCQ[]> {
    const result = await this.request<{ questions: MCQ[]; count: number }>("/questions/my-questions");
    // Backend returns { questions: [...], count: number }, extract questions array
    return Array.isArray(result) ? result : (result?.questions || []);
  }

  // MCQ Operations
  async answerEvaluation(data: {
    prompt?: string;
    subject: string;
    topic: string;
    question: string;
    file?: File;
    difficulty?: string;
    numQuestions?: number;
    includeCurrentAffairs?: boolean;
    singleCorrectOnly?: boolean;
    avoidDuplicate?: boolean;
  }): Promise<{ questions: MCQ[]; score?: number; count?: number }> {
    try {
      if (data.file) {
        // Handle file upload
        const formData = new FormData();
        formData.append("file", data.file);
        formData.append("subject", data.subject);
        formData.append("topic", data.topic);
        formData.append("difficulty", data.difficulty || 'Medium');
        formData.append("numQuestions", (data.numQuestions || 5).toString());
        formData.append(
          "includeCurrentAffairs",
          (data.includeCurrentAffairs || false).toString()
        );
        formData.append("singleCorrectOnly", (data.singleCorrectOnly || true).toString());
        formData.append("avoidDuplicate", (data.avoidDuplicate || true).toString());

        const user = JSON.parse(localStorage.getItem("user") || "{}");
        const token = user.token;

        const response = await fetch(
          `${API_BASE_URL}/questions/generate/file`,
          {
            method: "POST",
            headers: {
              ...(token && { Authorization: `Bearer ${token}` }),
            },
            body: formData,
          }
        );

        if (!response.ok) {
          throw new Error("File upload failed");
        }

        const result = await response.json();
        return { questions: result.data.questions, count: result.data.count };
      } else {
        // Handle text prompt
        const response = await this.request<{
          questions: MCQ[];
          count: number;
        }>("/questions/generate/text", {
          method: "POST",
          body: JSON.stringify({
            subject: data.subject,
            topic: data.topic,
            difficulty: data.difficulty,
            numQuestions: data.numQuestions,
            sourceContent: data.prompt,
            includeCurrentAffairs: data.includeCurrentAffairs,
            singleCorrectOnly: data.singleCorrectOnly,
            avoidDuplicate: data.avoidDuplicate,
          }),
        });

        return { questions: response.questions, count: response.count };
      }
    } catch (error) {
      console.error("MCQ generation failed:", error);

      // Provide specific error messages based on the error type
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new Error(
          "Unable to connect to the server. Please check your internet connection and try again."
        );
      }

      if (error instanceof Error) {
        throw new Error(`MCQ generation failed: ${error.message}`);
      }

      throw new Error(
        "MCQ generation failed due to an unexpected error. Please try again later."
      );
    }
  }

  // Check if user has access to specific content (for access control)
  async checkUserAccess(): Promise<{
    hasAccess: boolean;
    userRole: string;
    isRegistered: boolean;
  }> {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");

      if (!user.token) {
        return { hasAccess: false, userRole: "Guest", isRegistered: false };
      }

      // Test authentication by calling a protected endpoint
      const response = await this.request<any>("/questions/auth-test");

      return {
        hasAccess: true,
        userRole: response.user?.role || "Student",
        isRegistered: true,
      };
    } catch (error) {
      console.warn("🚫 User access check failed:", error);
      return { hasAccess: false, userRole: "Guest", isRegistered: false };
    }
  }

  // Test Operations
  async createTest(
    test: Omit<
      Test,
      | "_id"
      | "testId"
      | "createdAt"
      | "totalQuestions"
      | "totalMarks"
      | "status"
      | "isPublic"
    >,
    pdfFileId?: string
  ): Promise<Test> {
    const testData = {
      title: test.title,
      description: test.description,
      // subject: test.subject,
      difficulty: test.difficulty,
      duration: test.duration,
      questions: test.questions.map((q) => q.question._id), // Send only question IDs
      sourceType: test?.sourceType,
      uploadedFileInfo: test?.uploadedFileInfo, // Include file info
      pdfFileId: pdfFileId, // Include PDF file ID for linking
      testType: "Practice",
      isPublic: false,
      maxAttempts: 1,
      showResultImmediately: true,
      allowReview: true,
      allowBacktrack: true,
    };

    return await this.request<Test & { 
      aiGeneratedTitle?: string; 
      originalTitle?: string; 
      titleChanged?: boolean; 
    }>("/tests", {
      method: "POST",
      body: JSON.stringify(testData),
    });
  }

  async getUserTests(): Promise<Test[]> {
    return await this.request<Test[]>("/tests/my-tests");
  }

  async getTest(testId: string): Promise<Test> {
    return await this.request<Test>(`/tests/${testId}`);
  }

  // Test Attempt Operations
  async startTestAttempt(testId: string): Promise<TestAttempt> {
    return await this.request<TestAttempt>("/test-attempts/start", {
      method: "POST",
      body: JSON.stringify({ testId }),
    });
  }

  async saveTestAttempt(attempt: TestAttempt): Promise<TestAttempt> {
    const attemptId = attempt.attemptId || attempt._id;

    return await this.request<TestAttempt>(`/test-attempts/${attemptId}`, {
      method: "PUT",
      body: JSON.stringify({
        answers: attempt.answers,
        markedForReview: attempt.markedForReview,
      }),
    });
  }

  async submitTestAttempt(
    attemptId: string,
    results: { answers: any; markedForReview: number[]; timeTaken: number }
  ): Promise<TestResult> {
    return await this.request<TestResult>(
      `/test-attempts/${attemptId}/submit`,
      {
        method: "POST",
        body: JSON.stringify(results),
      }
    );
  }

  // Test Results Operations
  async getUserTestResults(): Promise<TestResult[]> {
    return await this.request<TestResult[]>(
      "/test-attempts/results/my-results"
    );
  }

  // Debug: Get all attempts for current user
  async getAllUserAttempts(): Promise<any[]> {
    return await this.request<any[]>("/test-attempts/debug/all-my-attempts");
  }

  async getTestResult(resultId: string): Promise<TestResult> {
    return await this.request<TestResult>(`/test-attempts/${resultId}/result`);
  }

  async getTestAttemptHistory(testId: string): Promise<TestResult[]> {
    return await this.request<TestResult[]>(
      `/test-attempts/test/${testId}/history`
    );
  }

  // Answer Evaluation Operations
  async evaluateTextAnswer(data: {
    language: string;
    questionMarks?: number;
    difficulty: string;
    question?: string;
    subject: string;
    answerText: string;
  }): Promise<{ evaluation: AnswerEvaluation; evaluationResult: any; jobId?: string }> {
    return this.request('/answer-evaluations/evaluate/text', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async evaluateFileAnswer(file: File, data: {
    language: string;
    questionMarks?: number;
    difficulty: string;
    question?: string;
    subject: string;
  }): Promise<{ evaluation: AnswerEvaluation; evaluationResult: any; jobId?: string }> {
    const formData = new FormData();
    formData.append('file', file);
    
    // Add all the form fields
    formData.append('language', data.language);
    if (data.questionMarks) {
      formData.append('questionMarks', data.questionMarks.toString());
    }
    formData.append('difficulty', data.difficulty);
    if (data.question) {
      formData.append('question', data.question);
    }
    formData.append('subject', data.subject);

    return this.request('/answer-evaluations/evaluate/file', {
      method: 'POST',
      body: formData,
    });
  }

  async getUserAnswerEvaluations(): Promise<AnswerEvaluation[]> {
    const result = await this.request<{evaluations: AnswerEvaluation[]}>("/answer-evaluations/my-evaluations");
    return result.evaluations;
  }

  async getAnswerEvaluation(evaluationId: string): Promise<{ evaluation: AnswerEvaluation }> {
    return await this.request<{ evaluation: AnswerEvaluation }>(`/answer-evaluations/${evaluationId}`);
  }

  async deleteAnswerEvaluation(evaluationId: string): Promise<{ deletedEvaluation: AnswerEvaluation }> {
    return await this.request<{ deletedEvaluation: AnswerEvaluation }>(`/answer-evaluations/${evaluationId}`, {
      method: "DELETE",
    });
  }

  async getAnswerEvaluationStats(): Promise<{ stats: any }> {
    return await this.request<{ stats: any }>("/answer-evaluations/stats/overview");
  }

  async getEvaluationProgress(jobId: string): Promise<{
    jobId: string;
    status: string;
    progress: number;
    step: string;
    result?: AnswerEvaluation;
    error?: string;
  }> {
    return this.request(`/answer-evaluations/progress/${jobId}`, {
      method: 'GET',
    });
  }

  async downloadEvaluationPDF(evaluationId: string): Promise<string> {
    const response = await this.request(`/answer-evaluations/${evaluationId}/download`, {
      method: 'GET',
    });
    return (response as { downloadUrl: string }).downloadUrl;
  }

  // Generate presigned URL for S3 files
  async generatePresignedUrl(s3Url: string): Promise<string> {
    const response = await this.request<{ presignedUrl: string }>('/files/presigned-url', {
      method: 'POST',
      body: JSON.stringify({ s3Url }),
    });
    return response.presignedUrl;
  }

  // User account management
  async deleteAccount(password: string): Promise<{ 
    deletedUserId: string; 
    deletedUserName: string; 
    deletedEmail: string; 
    cleanupSummary: {
      testAttempts: number;
      questions: number;
      questionFiles: number;
      tests: number;
      studentRecord: number;
    }
  }> {
    return await this.request<{ 
      deletedUserId: string; 
      deletedUserName: string; 
      deletedEmail: string; 
      cleanupSummary: {
        testAttempts: number;
        questions: number;
        questionFiles: number;
        tests: number;
        studentRecord: number;
      }
    }>("/users/account/delete", {
      method: "DELETE",
      body: JSON.stringify({ password }),
    });
  }

  // Study Plan API Methods
  async createStudyPlan(planData: StudyPlanData): Promise<StudyPlan> {
    return await this.request<StudyPlan>(`/study-plans`, {
      method: "POST",
      body: JSON.stringify(planData),
    });
  }

  async getStudyPlans(filters?: { status?: string; isActive?: boolean }): Promise<StudyPlan[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.isActive !== undefined) params.append('isActive', String(filters.isActive));
    
    const queryString = params.toString();
    const url = queryString ? `/study-plans?${queryString}` : '/study-plans';
    
    return await this.request<StudyPlan[]>(url);
  }

  async getActiveStudyPlan(): Promise<StudyPlan | null> {
    return await this.request<StudyPlan | null>(`/study-plans/active`);
  }

  async getStudyPlanById(planId: string): Promise<StudyPlan> {
    return await this.request<StudyPlan>(`/study-plans/${planId}`);
  }

  async updateStudyPlan(planId: string, planData: Partial<StudyPlanData>): Promise<StudyPlan> {
    return await this.request<StudyPlan>(`/study-plans/${planId}`, {
      method: "PUT",
      body: JSON.stringify(planData),
    });
  }

  async deleteStudyPlan(planId: string): Promise<void> {
    return await this.request<void>(`/study-plans/${planId}`, {
      method: "DELETE",
    });
  }

  async setActiveStudyPlan(planId: string): Promise<StudyPlan> {
    return await this.request<StudyPlan>(`/study-plans/${planId}/activate`, {
      method: "PATCH",
    });
  }

  async generateTasks(planId: string): Promise<unknown[]> {
    return await this.request<unknown[]>(`/study-plans/${planId}/generate-tasks`, {
      method: "POST",
    });
  }

  // RSS Feed methods
  async fetchRSSFeedFromRSSApp(): Promise<{
    items: unknown[];
    stats: {
      inserted: number;
      modified: number;
      matched: number;
      total: number;
      valid: number;
      invalid: number;
      feedTitle: string;
      feedDescription: string;
    };
  }> {
    return await this.request(`/rss-feeds/fetch`, {
      method: "GET",
    });
  }

  // Bookmark operations
  async createBookmark(data: {
    itemId: string;
    itemType?: 'rss' | 'article';
    title: string;
    url?: string;
    content?: string;
    content_text?: string;
    content_html?: string;
    tags?: string[];
    authors?: Array<{ name: string }>;
    image?: string;
    source?: string;
    date?: string;
  }): Promise<{ bookmark: any }> {
    return this.request('/bookmarks', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async deleteBookmark(itemId: string): Promise<void> {
    return this.request(`/bookmarks/${itemId}`, {
      method: 'DELETE'
    });
  }

  async getMyBookmarks(page: number = 1, limit: number = 50): Promise<{
    bookmarks: any[];
    count: number;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.request(`/bookmarks?page=${page}&limit=${limit}`);
  }

  async checkBookmark(itemId: string): Promise<{ isBookmarked: boolean; bookmark: any | null }> {
    return this.request(`/bookmarks/check/${itemId}`);
  }

  async getRSSFeedItems(limit?: number, queryParams?: Record<string, string | number | boolean>): Promise<{
    items: unknown[];
    count: number;
  }> {
    const searchParams = new URLSearchParams();
    if (limit) searchParams.append("limit", String(limit));
    if (queryParams) {
      Object.entries(queryParams).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
    }
    const queryString = searchParams.toString();
    return await this.request(`/rss-feeds${queryString ? `?${queryString}` : ""}`);
  }

  async getRSSFeedItem(itemId: string): Promise<RSSFeedItem> {
    const response = await this.request(`/rss-feeds/${itemId}`);
    const payload = (response as { item?: RSSFeedItem }).item ?? response;
    return payload as RSSFeedItem;
  }

  async generateRSSGist(itemId: string): Promise<NewsGist> {
    const response = await this.request(`/rss-feeds/${itemId}/gist`, {
      method: "POST",
    });
    const payload = (response as { gist?: Partial<NewsGist> }).gist ?? response;
    const normalized: NewsGist = {
      summary: (payload as any).summary ?? "",
      keyPoints:
        (payload as any).keyPoints ??
        (payload as any).key_points ??
        [],
      tags:
        (payload as any).tags ??
        (payload as any).gsTags ??
        (payload as any).gs_tags ??
        [],
      tone: (payload as any).tone,
      sentiment: (payload as any).sentiment,
      wordCount:
        (payload as any).wordCount ?? (payload as any).word_count ?? undefined,
      actionItems:
        (payload as any).actionItems ??
        (payload as any).action_items ??
        [],
    };
    return normalized;
  }

  async generateRSSMCQ(itemId: string): Promise<GeneratedMCQ & { savedQuestionId?: string }> {
    const response = await this.request(`/rss-feeds/${itemId}/mcq`, {
      method: "POST",
    });
    const payload = (response as { mcq?: Partial<GeneratedMCQ>; savedQuestionId?: string }).mcq ?? response;
    const savedQuestionId = (response as { savedQuestionId?: string }).savedQuestionId;
    const normalized: GeneratedMCQ & { savedQuestionId?: string } = {
      question:
        (payload as any).question ??
        (payload as any).questionText ??
        "",
      options: (payload as any).options ?? [],
      correctOption:
        (payload as any).correctOption ??
        (payload as any).correct_option ??
        (payload as any).correctAnswer ??
        (payload as any).correct_answer ??
        0,
      explanation: (payload as any).explanation,
      savedQuestionId: savedQuestionId || (payload as any).savedQuestionId,
    };
    return normalized;
  }

  // RSS Widget methods
  async getEnabledWidgets(): Promise<{
    widgets: Array<{
      _id: string;
      widgetId: string;
      name: string;
      url: string;
      type: string;
      enabled: boolean;
    }>;
  }> {
    return await this.request(`/rss-widgets/enabled`, {
      method: "GET",
    });
  }

}

export const apiService = new APIService();
export type { AnswerEvaluation, MCQ, MCQFile, Test, TestAttempt, TestResult };

