// Subject service for student frontend - fetches from admin API
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1";

export interface Subject {
  _id: string;
  name: string;
  code: string;
  description?: string;
  status: 'active' | 'inactive';
  questionCount: number;
  testCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectListResponse {
  subjects: Subject[];
  pagination: {
    current: number;
    pages: number;
    total: number;
    limit: number;
  };
}

class SubjectService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const token = user.token;

    const config: RequestInit = {
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {

      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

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
          "Backend server appears to be offline. Using fallback subjects."
        );
        throw new Error(
          "Backend server is not running. Using fallback subjects."
        );
      }

      throw error;
    }
  }

  // Get all active subjects (students can only see active subjects)
  async getActiveSubjects(): Promise<Subject[]> {
    try {
      const response = await this.request<SubjectListResponse>("/subjects", {
        method: "GET",
      });
      return response.subjects || [];
    } catch (error) {
      console.error("Failed to fetch active subjects:", error);
      
      // Return fallback subjects if API fails
      return this.getFallbackSubjects();
    }
  }

  // Get single subject by ID
  async getSubject(id: string): Promise<Subject> {
    try {
      return await this.request<Subject>(`/subjects/${id}`);
    } catch (error) {
      console.error("Failed to fetch subject:", error);
      // Return fallback subject if API fails
      const fallbackSubjects = this.getFallbackSubjects();
      const fallbackSubject = fallbackSubjects.find(s => s._id === id);
      if (fallbackSubject) {
        return fallbackSubject;
      }
      throw error;
    }
  }

  // Fallback subjects when API is not available
  getFallbackSubjects(): Subject[] {
    return [
      {
        _id: "fallback-gs1",
        name: "General Studies Paper 1",
        code: "GS1",
        description: "History, Geography, Art & Culture",
        status: "active",
        questionCount: 0,
        testCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: "fallback-gs2",
        name: "General Studies Paper 2",
        code: "GS2",
        description: "Governance, Constitution, Polity",
        status: "active",
        questionCount: 0,
        testCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: "fallback-gs3",
        name: "General Studies Paper 3",
        code: "GS3",
        description: "Technology, Economic Development, Environment",
        status: "active",
        questionCount: 0,
        testCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: "fallback-gs4",
        name: "General Studies Paper 4",
        code: "GS4",
        description: "Ethics, Integrity, Aptitude",
        status: "active",
        questionCount: 0,
        testCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: "fallback-essay",
        name: "Essay",
        code: "ESSAY",
        description: "Essay Writing Practice",
        status: "active",
        questionCount: 0,
        testCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        _id: "fallback-csat",
        name: "CSAT",
        code: "CSAT",
        description: "Civil Services Aptitude Test",
        status: "active",
        questionCount: 0,
        testCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }

  // Get default subject (General Studies Paper 1)
  getDefaultSubject(): Subject {
    return {
      _id: "default-gs1",
      name: "General Studies Paper 1",
      code: "GS1",
      description: "History, Geography, Art & Culture",
      status: "active",
      questionCount: 0,
      testCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}

export const subjectService = new SubjectService();
export default subjectService;
