// frontend/src/api/answerEvaluation.api.ts
import axiosInstance from "./axiosInstance";

export interface EvaluatedByInfo {
  _id: string;
  fullName?: string;
  email?: string;
  userId?: string;
  studentId?: string;
  role?: string;
}

export interface AnswerEvaluation {
  _id?: string;
  evaluationId?: string;
  question: string;
  subject: "GS1" | "GS2" | "GS3" | "GS4" | "Essay" | "CSAT";
  topic: string;
  answerText?: string;
  answerFile?: string;
  answerType: "Text" | "File";
  overallScore: number;
  overallScoreMax: number;
  detailedAnalysis: {
    content: DetailedItem;
    structure: DetailedItem;
    examples: DetailedItem;
    analysis: DetailedItem;
    grammar: DetailedItem;
  };
  feedback: {
    strengths: string[];
    improvements: string[];
  };
  aiSuggestions: string[];
  modelAnswer?: string;
  status: "Processing" | "Completed" | "Failed";
  createdAt?: string;
  evaluatedBy?: EvaluatedByInfo; // populated for admin list
  evaluatedByModel?: "User" | "Student";
  fileProcessing?: {
    originalFileName?: string;
    fileSize?: number;
    extractedText?: string;
    processingStatus?: "Pending" | "Processing" | "Completed" | "Failed";
  };
}

export type DetailedItem = { label: string; score: number; max: number };

export const AnswerEvaluationApi = {
  async getMyEvaluations(params?: { subject?: string; topic?: string; status?: string }): Promise<AnswerEvaluation[]> {
    const res = await axiosInstance.get("/answer-evaluations/my-evaluations", { params });
    // Backend returns { success, message, data: { evaluations, count } }
    return res.data?.data?.evaluations ?? [];
  },

  async getEvaluationById(evaluationId: string): Promise<AnswerEvaluation> {
    const res = await axiosInstance.get(`/answer-evaluations/${evaluationId}`);
    return res.data?.data?.evaluation;
  },

  async evaluateTextAnswer(data: { question: string; subject: string; topic: string; answerText: string }): Promise<{
    evaluation: AnswerEvaluation;
    evaluationResult: unknown;
  }> {
    const res = await axiosInstance.post("/answer-evaluations/evaluate/text", data);
    return res.data?.data;
  },

  async evaluateFileAnswer(file: File, data: { question: string; subject: string; topic?: string }): Promise<{
    evaluation: AnswerEvaluation;
    evaluationResult: unknown;
    s3Url: string;
  }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("question", data.question);
    formData.append("subject", data.subject);
    if (data.topic) {
      formData.append("topic", data.topic);
    }

    const res = await axiosInstance.post("/answer-evaluations/evaluate/file", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
  },

  async deleteEvaluation(evaluationId: string): Promise<AnswerEvaluation> {
    const res = await axiosInstance.delete(`/answer-evaluations/${evaluationId}`);
    return res.data?.data?.deletedEvaluation;
  },

  async getStats(): Promise<unknown> {
    const res = await axiosInstance.get("/answer-evaluations/stats/overview");
    return res.data?.data?.stats;
  },

  async adminGetAllEvaluations(params: {
    subject?: string;
    topic?: string;
    status?: string;
    answerType?: string;
    evaluatedByModel?: "User" | "Student";
    q?: string;
    minScore?: number;
    maxScore?: number;
    startDate?: string; // ISO
    endDate?: string;   // ISO
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }): Promise<{ evaluations: AnswerEvaluation[]; total: number; page: number; limit: number; totalPages: number }> {
    const res = await axiosInstance.get("/answer-evaluations/admin/all", { params });
    return res.data?.data;
  },

  async adminGetEvaluationById(evaluationId: string): Promise<AnswerEvaluation> {
    const res = await axiosInstance.get(`/answer-evaluations/admin/by-id/${evaluationId}`);
    return res.data?.data?.evaluation;
  },

  async adminGetStats(): Promise<{ stats: unknown }> {
    const res = await axiosInstance.get("/answer-evaluations/admin/stats/overview");
    return res.data?.data;
  },
};