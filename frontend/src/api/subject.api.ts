import axiosInstance from './axiosInstance';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api/v1';

export interface Subject {
  _id: string;
  name: string;
  code: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    _id: string;
    fullName: string;
    email: string;
  };
}

export interface CreateSubjectData {
  name: string;
  code: string;
  status?: 'active' | 'inactive';
}

export interface UpdateSubjectData {
  name?: string;
  code?: string;
  status?: 'active' | 'inactive';
}

export interface SubjectStats {
  totalSubjects: number;
  activeSubjects: number;
  inactiveSubjects: number;
}

export interface PaginatedSubjects {
  subjects: Subject[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

class SubjectAPI {
  private baseURL = `${API_BASE_URL}/subjects`;

  // Get all subjects with pagination and filtering
  async getSubjects(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<PaginatedSubjects> {
    try {
      const response = await axiosInstance.get(this.baseURL, { params });
      return response.data.data;
    } catch (error) {
      console.error('Error fetching subjects:', error);
      throw error;
    }
  }

  // Get active subjects only (for dropdowns)
  async getActiveSubjects(): Promise<Subject[]> {
    try {
      const response = await axiosInstance.get(`${this.baseURL}?status=active&limit=100`);
      return response.data.data.subjects || [];
    } catch (error) {
      console.error('Error fetching active subjects:', error);
      // Return fallback subjects if API fails
      return this.getFallbackSubjects();
    }
  }

  // Get single subject by ID
  async getSubject(id: string): Promise<Subject> {
    try {
      const response = await axiosInstance.get(`${this.baseURL}/${id}`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching subject:', error);
      throw error;
    }
  }

  // Create new subject
  async createSubject(data: CreateSubjectData): Promise<Subject> {
    try {
      const response = await axiosInstance.post(this.baseURL, data);
      return response.data.data;
    } catch (error) {
      console.error('Error creating subject:', error);
      throw error;
    }
  }

  // Update subject
  async updateSubject(id: string, data: UpdateSubjectData): Promise<Subject> {
    try {
      const response = await axiosInstance.put(`${this.baseURL}/${id}`, data);
      return response.data.data;
    } catch (error) {
      console.error('Error updating subject:', error);
      throw error;
    }
  }

  // Delete subject
  async deleteSubject(id: string): Promise<void> {
    try {
      await axiosInstance.delete(`${this.baseURL}/${id}`);
    } catch (error) {
      console.error('Error deleting subject:', error);
      throw error;
    }
  }

  // Toggle subject status
  async toggleSubjectStatus(id: string): Promise<Subject> {
    try {
      const response = await axiosInstance.patch(`${this.baseURL}/${id}/toggle-status`);
      return response.data.data;
    } catch (error) {
      console.error('Error toggling subject status:', error);
      throw error;
    }
  }

  // Get subject statistics
  async getSubjectStats(): Promise<SubjectStats> {
    try {
      const response = await axiosInstance.get(`${this.baseURL}/stats`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching subject stats:', error);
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
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: "fallback-gs2",
        name: "General Studies Paper 2",
        code: "GS2",
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: "fallback-gs3",
        name: "General Studies Paper 3",
        code: "GS3",
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: "fallback-gs4",
        name: "General Studies Paper 4",
        code: "GS4",
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: "fallback-essay",
        name: "Essay",
        code: "ESSAY",
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: "fallback-csat",
        name: "CSAT",
        code: "CSAT",
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
  }
}

export const subjectAPI = new SubjectAPI();