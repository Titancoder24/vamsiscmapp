import {
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Target,
  Trash2,
  User,
  XCircle,
  ArrowLeft,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import QuestionAPI from "../api/question.api";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

interface Question {
  _id: string;
  questionText: string;
  type: string;
  topic: string;
  difficulty: string;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  explanation: string;
  tags: string[];
  sourceType: string;
  sourceContent: string;
  sourceFile?: string;
  generatedBy: {
    _id: string;
    fullName: string;
    email: string;
    role: string;
  };
  generationMethod: string;
  status: string;
  isValidated: boolean;
  createdAt: string;
  updatedAt: string;
  usageCount: number;
}

const getErrorMessage = (err: unknown): string => {
  if (typeof err === "object" && err !== null) {
    const maybeAxios = err as { response?: { data?: { message?: string } } };
    const message = maybeAxios?.response?.data?.message;
    if (typeof message === "string") return message;
  }
  return "An unexpected error occurred";
};

const MCQCollection: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const collectionName = searchParams.get("name") || "";
  const mode = searchParams.get("mode") || "tags";
  const sourceType = searchParams.get("sourceType");
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      
      if (mode === "tags") {
        filters.tags = collectionName;
      } else if (mode === "topic") {
        filters.topic = collectionName;
      }
      
      if (sourceType) {
        filters.sourceType = sourceType;
      }
      
      const response = await QuestionAPI.getAllQuestionsForAdmin(filters);
      const questions = response.data?.data?.questions || response.data?.questions || response.data || [];
      setQuestions(questions);
    } catch (error: unknown) {
      console.error("Failed to fetch questions:", error);
      toast.error(getErrorMessage(error) || "Failed to fetch questions");
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (collectionName) {
      fetchQuestions();
    }
  }, [collectionName, mode, sourceType]);

  const handleValidateQuestion = async (questionId: string, isValid: boolean) => {
    try {
      await QuestionAPI.validateQuestion(questionId, isValid);
      toast.success(isValid ? "Question validated successfully" : "Question marked as invalid");
      fetchQuestions();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error) || "Failed to validate question");
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!window.confirm("Are you sure you want to delete this question?")) return;
    
    try {
      await QuestionAPI.deleteQuestion(questionId);
      toast.success("Question deleted successfully");
      fetchQuestions();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error) || "Failed to delete question");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Published":
        return "bg-green-100 text-green-800";
      case "Draft":
        return "bg-yellow-100 text-yellow-800";
      case "Archived":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Easy":
        return "bg-green-100 text-green-800";
      case "Medium":
        return "bg-yellow-100 text-yellow-800";
      case "Hard":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (!collectionName) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-600">No collection specified</p>
            <Button
              onClick={() => navigate("/mcq-bank")}
              className="mt-4"
              variant="outline"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to MCQ Bank
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Button
              onClick={() => navigate("/mcq-bank")}
              variant="ghost"
              size="sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Collection: {collectionName}</h1>
          <p className="text-gray-600">
            {questions.length} question{questions.length !== 1 ? "s" : ""} in this collection
            {mode === "tags" ? " (Tag-based)" : " (Topic-based)"}
          </p>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-8">
            <p>Loading questions...</p>
          </div>
        ) : questions.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600">No questions found in this collection</p>
            </CardContent>
          </Card>
        ) : (
          questions.map((question) => (
            <Card key={question._id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className={getStatusColor(question.status)}>
                        {question.status}
                      </Badge>
                      <Badge className={getDifficultyColor(question.difficulty)}>
                        {question.difficulty}
                      </Badge>
                      {question.isValidated ? (
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Validated
                        </Badge>
                      ) : (
                        <Badge className="bg-yellow-100 text-yellow-800">
                          <Clock className="w-3 h-3 mr-1" />
                          Pending Review
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg">{question.questionText}</CardTitle>
                  </div>
                  <div className="flex gap-2">
                    {!question.isValidated && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleValidateQuestion(question._id, true)}
                          className="text-green-600 hover:text-green-700"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleValidateQuestion(question._id, false)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteQuestion(question._id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Question Options */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {question.options.map((option, index) => (
                      <div
                        key={index}
                        className={`p-2 rounded border ${
                          option.isCorrect
                            ? "bg-green-50 border-green-200 text-green-800"
                            : "bg-gray-50 border-gray-200"
                        }`}
                      >
                        <span className="font-medium">
                          {String.fromCharCode(65 + index)}.
                        </span>{" "}
                        {option.text}
                        {option.isCorrect && (
                          <CheckCircle className="w-4 h-4 inline ml-2 text-green-600" />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Question Details */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                    <div className="flex items-center text-sm text-gray-600">
                      <Target className="w-4 h-4 mr-2" />
                      <span>
                        <strong>Topic:</strong> {question.topic}
                      </span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <User className="w-4 h-4 mr-2" />
                      <span>
                        <strong>Generated by:</strong> {question.generatedBy.fullName} (
                        {question.generatedBy.role})
                      </span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="w-4 h-4 mr-2" />
                      <span>
                        <strong>Created:</strong>{" "}
                        {new Date(question.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Explanation */}
                  {question.explanation && (
                    <div className="pt-2 border-t">
                      <p className="text-sm text-gray-600">
                        <strong>Explanation:</strong> {question.explanation}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default MCQCollection;




