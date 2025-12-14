import {
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Filter,
  RefreshCw,
  Target,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import QuestionAPI from "../api/question.api";
// import { type Subject } from '../api/subject.api';
import TestAPI from "../api/test.api";
// import { SubjectSelector } from '../components/SubjectSelector';
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";

interface Question {
  _id: string;
  questionText: string;
  type: string;
  // subject: string;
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

interface Test {
  _id: string;
  testId: string;
  title: string;
  description?: string;
  // subject: string;
  difficulty: string;
  duration: number;
  totalQuestions: number;
  totalMarks: number;
  status: string;
  isPublic: boolean;
  createdBy: {
    _id: string;
    fullName: string;
    email: string;
    role: string;
  };
  createdAt: string;
  totalAttempts: number;
  averageScore: number;
}

interface QuestionStats {
  total: number;
  byStatus: {
    Draft: number;
    Published: number;
    Archived: number;
  };
  byDifficulty: {
    Easy: number;
    Medium: number;
    Hard: number;
  };
  // bySubject: {
  //   [key: string]: number;
  // };
  validated: number;
  unvalidated: number;
}

type QuestionFilters = Partial<{
  search: string;
  // subject: string;
  difficulty: string;
  status: string;
  generatedBy: string;
  tags: string;
  sourceFile: string;
}>;

type TestFilters = Partial<{
  search: string;
  // subject: string;
  difficulty: string;
  status: string;
  createdBy: string;
}>;

const getErrorMessage = (err: unknown): string => {
  if (typeof err === "object" && err !== null) {
    const maybeAxios = err as { response?: { data?: { message?: string } } };
    const message = maybeAxios?.response?.data?.message;
    if (typeof message === "string") return message;
  }
  return "An unexpected error occurred";
};

const MCQBank: React.FC = () => {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [stats, setStats] = useState<QuestionStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [viewMode, setViewMode] = useState<
    "collections" | "questions" | "tests"
  >("collections"); // Added tests view mode

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");

  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedGeneratedBy, setSelectedGeneratedBy] = useState("all");
  const [selectedCollection, setSelectedCollection] = useState("all");
  const [selectedFile, setSelectedFile] = useState("all");
  const [availableFiles, setAvailableFiles] = useState<
    Array<{
      url: string;
      name: string;
      sourceType: string;
      testId?: string;
      testTitle?: string;
      createdAt: string;
      questionCount: number;
    }>
  >([]);
  const [selectedFileDetails, setSelectedFileDetails] = useState<{
    url: string;
    name: string;
    sourceType: string;
    testId?: string;
    testTitle?: string;
    createdAt: string;
    questionCount: number;
  } | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      const filters: QuestionFilters = {};

      if (searchQuery) filters.search = searchQuery;
      // if (selectedSubject && selectedSubject !== 'all') filters.subject = selectedSubject;
      if (selectedDifficulty && selectedDifficulty !== "all")
        filters.difficulty = selectedDifficulty;
      if (selectedStatus && selectedStatus !== "all")
        filters.status = selectedStatus;
      if (selectedGeneratedBy && selectedGeneratedBy !== "all")
        filters.generatedBy = selectedGeneratedBy;
      if (selectedCollection && selectedCollection !== "all")
        filters.tags = selectedCollection; // Filter by collection name in tags
      if (selectedFile && selectedFile !== "all")
        filters.sourceFile = selectedFile;

      let response;
      if (activeTab === "my-questions") {
        response = await QuestionAPI.getMyQuestions(filters);
      } else {
        response = await QuestionAPI.getAllQuestionsForAdmin(filters);
      }
      // Handle different response structures
      const questions =
        response.data?.data?.questions ||
        response.data?.questions ||
        response.data ||
        [];
      setQuestions(questions);
    } catch (error: unknown) {
      console.error("Failed to fetch questions:", error);
      toast.error(getErrorMessage(error) || "Failed to fetch questions");
      // Set empty array on error to prevent blank page
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }, [
    activeTab,
    searchQuery,
    selectedDifficulty,
    selectedStatus,
    selectedGeneratedBy,
    selectedCollection,
    selectedFile,
  ]);

  const fetchTests = useCallback(async () => {
    try {
      setLoading(true);
      const filters: TestFilters = {};

      if (searchQuery) filters.search = searchQuery;
      // if (selectedSubject && selectedSubject !== 'all') filters.subject = selectedSubject;
      if (selectedDifficulty && selectedDifficulty !== "all")
        filters.difficulty = selectedDifficulty;
      if (selectedStatus && selectedStatus !== "all")
        filters.status = selectedStatus;
      if (selectedGeneratedBy && selectedGeneratedBy !== "all")
        filters.createdBy = selectedGeneratedBy;

      const response = await TestAPI.getAllTests(filters);

      // Handle different response structures
      const tests =
        response.data?.data?.tests ||
        response.data?.tests ||
        response.data ||
        [];
      setTests(tests);
    } catch (error: unknown) {
      console.error("Failed to fetch tests:", error);
      toast.error(getErrorMessage(error) || "Failed to fetch tests");
      setTests([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedDifficulty, selectedStatus, selectedGeneratedBy]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await QuestionAPI.getQuestionStats();
      // Handle different response structures for stats
      const stats = response.data?.data || response.data;
      setStats(stats);
    } catch (error: unknown) {
      console.error("Failed to fetch stats:", error);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchQuestions();
    if (viewMode === "tests") {
      fetchTests();
    }
  }, [
    searchQuery,
    selectedDifficulty,
    selectedStatus,
    selectedGeneratedBy,
    selectedCollection,
    activeTab,
    viewMode,
    fetchQuestions,
    fetchTests,
  ]);

  const handleValidateQuestion = async (
    questionId: string,
    isValid: boolean
  ) => {
    try {
      await QuestionAPI.validateQuestion(questionId, isValid);
      toast.success(
        isValid
          ? "Question validated successfully"
          : "Question marked as invalid"
      );
      fetchQuestions();
      fetchStats();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error) || "Failed to validate question");
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!window.confirm("Are you sure you want to delete this question?"))
      return;

    try {
      await QuestionAPI.deleteQuestion(questionId);
      toast.success("Question deleted successfully");
      fetchQuestions();
      fetchStats();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error) || "Failed to delete question");
    }
  };

  const handleDeleteTest = async (testId: string) => {
    if (!window.confirm("Are you sure you want to delete this test?")) return;

    try {
      await TestAPI.deleteTest(testId);
      toast.success("Test deleted successfully");
      fetchTests();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error) || "Failed to delete test");
    }
  };

  const handlePublishTest = async (testId: string) => {
    try {
      await TestAPI.publishTest(testId);
      toast.success("Test published successfully");
      fetchTests();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error) || "Failed to publish test");
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    // setSelectedSubject('all');
    setSelectedDifficulty("all");
    setSelectedStatus("all");
    setSelectedGeneratedBy("all");
    setSelectedCollection("all");
    setSelectedFile("all");
    setSelectedFileDetails(null);
  };

  // Fetch available files
  const fetchFiles = useCallback(async () => {
    try {
      const response = await QuestionAPI.getFilesWithQuestions();
      const files = response.data?.data?.files || response.data?.files || [];
      setAvailableFiles(files);
    } catch (error: unknown) {
      console.error("Failed to fetch files:", error);
      // Don't show error toast for files, just log it
    }
  }, []);

  // Load files on mount
  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // Update selected file details when file changes
  useEffect(() => {
    if (selectedFile && selectedFile !== "all") {
      const file = availableFiles.find((f) => f.url === selectedFile);
      setSelectedFileDetails(file || null);
    } else {
      setSelectedFileDetails(null);
    }
  }, [selectedFile, availableFiles]);

  const filteredQuestions = questions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(questions.length / itemsPerPage);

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

  const handleViewCollection = (
    collectionName: string,
    options?: { mode?: "tags" | "topic"; sourceType?: string }
  ) => {
    const params = new URLSearchParams({ name: collectionName });
    if (options?.mode) params.set("mode", options.mode);
    if (options?.sourceType) params.set("sourceType", options.sourceType);
    navigate(`/mcq-collection?${params.toString()}`);
  };

  const handleViewFile = async (fileUrl: string) => {
    try {
      if (!fileUrl) {
        toast.error('File URL not found');
        return;
      }
      
      // Generate presigned URL for secure access
      const presignedUrl = await QuestionAPI.generatePresignedUrl(fileUrl);
      
      // Open file in new tab
      window.open(presignedUrl, '_blank');
    } catch (error: unknown) {
      console.error('Error opening file:', error);
      toast.error(getErrorMessage(error) || 'Failed to load file. Please try again.');
    }
  };

  // Get unique collections from questions
  const getUniqueCollections = () => {
    const collections = new Set<string>();
    const excluded = ["Easy", "Medium", "Hard", "GS1", "GS2", "GS3", "GS4"];
    questions.forEach((question) => {
      const hasTags = Array.isArray(question.tags) && question.tags.length > 0;
      const candidateNames = hasTags
        ? question.tags.filter(
            (tag) => tag.length > 10 && !excluded.includes(tag)
          )
        : [question.topic]; // Fallback to topic when no tags

      candidateNames.forEach((name) => {
        if (name) collections.add(name);
      });
    });
    return Array.from(collections).sort();
  };
  const getCollectionsWithDetails = () => {
    const collectionsMap = new Map<
      string,
      {
        name: string;
        questionCount: number;
        // subjects: Set<string>;
        difficulties: Set<string>;
        createdDates: Date[];
        generators: Set<string>;
        hasTagsDerived: boolean;
        hasTopicDerived: boolean;
        sourceTypes: Set<string>;
      }
    >();

    const excluded = ["Easy", "Medium", "Hard", "GS1", "GS2", "GS3", "GS4"];

    // Apply filters to questions before processing collections
    let filteredQuestions = questions;

    // Filter by search query
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase();
      filteredQuestions = filteredQuestions.filter(
        (q) =>
          q.questionText?.toLowerCase().includes(searchLower) ||
          q.topic?.toLowerCase().includes(searchLower) ||
          q.tags?.some((tag) => tag.toLowerCase().includes(searchLower))
      );
    }

    // Filter by difficulty
    if (selectedDifficulty && selectedDifficulty !== "all") {
      filteredQuestions = filteredQuestions.filter(
        (q) => q.difficulty === selectedDifficulty
      );
    }

    // Filter by status
    if (selectedStatus && selectedStatus !== "all") {
      filteredQuestions = filteredQuestions.filter(
        (q) => q.status === selectedStatus
      );
    }

    // Filter by file
    if (selectedFile && selectedFile !== "all") {
      filteredQuestions = filteredQuestions.filter(
        (q) => q.sourceFile === selectedFile
      );
    }

    // Filter by collection (tags)
    if (selectedCollection && selectedCollection !== "all") {
      filteredQuestions = filteredQuestions.filter(
        (q) =>
          q.tags?.includes(selectedCollection) || q.topic === selectedCollection
      );
    }

    filteredQuestions.forEach((question) => {
      if (!question) return; // skip null/undefined questions

      const hasTags = Array.isArray(question.tags) && question.tags.length > 0;

      const candidateNames = hasTags
        ? question.tags.filter(
            (tag) => tag && tag.length > 10 && !excluded.includes(tag)
          )
        : question.topic
        ? [question.topic]
        : []; // fallback empty if no topic

      candidateNames.forEach((name) => {
        if (!name) return;

        if (!collectionsMap.has(name)) {
          collectionsMap.set(name, {
            name,
            questionCount: 0,
            // subjects: new Set(),
            difficulties: new Set(),
            createdDates: [],
            generators: new Set(),
            hasTagsDerived: false,
            hasTopicDerived: false,
            sourceTypes: new Set(),
          });
        }

        const collection = collectionsMap.get(name)!;

        collection.questionCount++;

        // if (question.subject) {
        //   collection.subjects.add(question.subject);
        // }

        if (question.difficulty) {
          collection.difficulties.add(question.difficulty);
        }

        if (question.createdAt) {
          const date = new Date(question.createdAt);
          if (!isNaN(date.getTime())) {
            collection.createdDates.push(date);
          }
        }

        // safe generator handling
        if (question.generatedBy?.fullName) {
          collection.generators.add(question.generatedBy.fullName);
        } else {
          collection.generators.add("Unknown");
        }

        if (question.sourceType) {
          collection.sourceTypes.add(question.sourceType);
        }

        if (hasTags) {
          collection.hasTagsDerived = true;
        } else if (question.topic) {
          collection.hasTopicDerived = true;
        }
      });
    });

    return Array.from(collectionsMap.values()).sort(
      (a, b) =>
        (b.createdDates[0]?.getTime() || 0) -
        (a.createdDates[0]?.getTime() || 0) // Sort by latest creation date
    );
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            MCQ Question Bank
          </h1>
          <p className="text-gray-600">
            {viewMode === "collections"
              ? "Browse collections and manage questions"
              : viewMode === "questions"
              ? "Manage and review generated questions"
              : "View and manage tests created by students"}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <Button
              variant={viewMode === "collections" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("collections")}
              className="text-xs"
            >
              📁 Collections
            </Button>
            {/* <Button
              variant={viewMode === 'questions' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('questions')}
              className="text-xs"
            >
              📝 Questions
            </Button> */}
            {/* <Button
              variant={viewMode === 'tests' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('tests')}
              className="text-xs"
            >
              🧪 Tests
            </Button> */}
          </div>
          {/* <div className="flex gap-2">
            <Button onClick={() => window.location.href = '/test-creation'} variant="outline">
              Create Test
            </Button>
            <Button onClick={() => window.location.href = '/mcq-generator'}>
              Generate New MCQs
            </Button>
          </div> */}
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Questions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Validated
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.validated}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Pending Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {stats.unvalidated}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Published
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {stats.byStatus?.Published || 0}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All Questions</TabsTrigger>
          <TabsTrigger value="my-questions">My Questions</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {viewMode === "tests" ? (
            /* Tests View */
            <div className="space-y-4">
              {/* Tests List */}
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8">
                    <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
                    <p>Loading tests...</p>
                  </div>
                ) : tests.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-8">
                      <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-600">No tests found</p>
                      <p className="text-sm text-gray-500 mt-2">
                        Students haven't created any tests yet
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  tests.map((test) => (
                    <Card
                      key={test._id}
                      className="hover:shadow-md transition-shadow"
                    >
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={getStatusColor(test.status)}>
                                {test.status}
                              </Badge>
                              <Badge
                                className={getDifficultyColor(test.difficulty)}
                              >
                                {test.difficulty}
                              </Badge>
                              <Badge className="bg-blue-100 text-blue-800">
                                {test.totalQuestions} Questions
                              </Badge>
                              <Badge className="bg-purple-100 text-purple-800">
                                {test.duration} min
                              </Badge>
                            </div>
                            <CardTitle className="text-lg">
                              {test.title}
                            </CardTitle>
                            {test.description && (
                              <p className="text-gray-600 mt-1">
                                {test.description}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {test.status === "Draft" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePublishTest(test._id)}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Publish
                              </Button>
                            )}
                            <Button
                              size="sm"
                              onClick={() => {
                                const userfrontUrl =
                                  import.meta.env.VITE_USERFRONT_URL ||
                                  "http://localhost:5001";
                                const testUrl = `${userfrontUrl}/quiz-attempt?testId=${test._id}`;
                                window.open(testUrl, "_blank");
                              }}
                              className="bg-green-600 hover:bg-green-700 text-white"
                              disabled={
                                test.status !== "Published" &&
                                test.status !== "Active"
                              }
                            >
                              <BookOpen className="w-4 h-4 mr-1" />
                              Start Test
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteTest(test._id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {/* Test Details */}
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            {/* <div className="flex items-center text-sm text-gray-600">
                              <BookOpen className="w-4 h-4 mr-2" />
                              <span><strong>Subject:</strong> {test.subject}</span>
                            </div> */}
                            <div className="flex items-center text-sm text-gray-600">
                              <Target className="w-4 h-4 mr-2" />
                              <span>
                                <strong>Marks:</strong> {test.totalMarks}
                              </span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <User className="w-4 h-4 mr-2" />
                              <span>
                                <strong>Created by:</strong>{" "}
                                {test.createdBy.fullName} ({test.createdBy.role}
                                )
                              </span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <Calendar className="w-4 h-4 mr-2" />
                              <span>
                                <strong>Created:</strong>{" "}
                                {new Date(test.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>

                          {/* Test Stats */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600">
                                {test.totalAttempts}
                              </div>
                              <div className="text-sm text-gray-600">
                                Total Attempts
                              </div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-green-600">
                                {test.averageScore || 0}%
                              </div>
                              <div className="text-sm text-gray-600">
                                Average Score
                              </div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-purple-600">
                                {test.isPublic ? "Public" : "Private"}
                              </div>
                              <div className="text-sm text-gray-600">
                                Visibility
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          ) : viewMode === "collections" ? (
            /* Collections View */
            <div className="space-y-4">
              {/* Filters */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <Filter className="w-5 h-5 mr-2" />
                    Filters
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-8 gap-4">
                    <div>
                      <Input
                        placeholder="Search collections..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Select
                        value={selectedDifficulty}
                        onValueChange={setSelectedDifficulty}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Difficulty" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Difficulties</SelectItem>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Select
                        value={selectedStatus}
                        onValueChange={setSelectedStatus}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="Draft">Draft</SelectItem>
                          <SelectItem value="Published">Published</SelectItem>
                          <SelectItem value="Archived">Archived</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Select
                        value={selectedCollection}
                        onValueChange={setSelectedCollection}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Collection" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Collections</SelectItem>
                          {getUniqueCollections().map((collection) => (
                            <SelectItem key={collection} value={collection}>
                              {collection.length > 20
                                ? collection.substring(0, 20) + "..."
                                : collection}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Select
                        value={selectedFile}
                        onValueChange={setSelectedFile}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="File Upload" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Files</SelectItem>
                          {availableFiles.map((file) => (
                            <SelectItem key={file.url} value={file.url}>
                              {file.name.length > 25
                                ? file.name.substring(0, 25) + "..."
                                : file.name}{" "}
                              ({file.questionCount})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Button
                        variant="outline"
                        onClick={clearFilters}
                        className="w-full"
                      >
                        Clear Filters
                      </Button>
                    </div>
                    <div>
                      <Button onClick={fetchQuestions} className="w-full">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Refresh
                      </Button>
                    </div>
                  </div>

                  {/* File Details Card */}
                  {selectedFileDetails && (
                    <Card className="mt-4 bg-blue-50 border-blue-200">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center justify-between">
                          <span>📄 File Details</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedFile("all");
                              setSelectedFileDetails(null);
                            }}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">File Name</p>
                            <p className="font-medium">
                              {selectedFileDetails.name}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Source Type</p>
                            <Badge variant="outline">
                              {selectedFileDetails.sourceType}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">
                              Questions Count
                            </p>
                            <p className="font-medium text-blue-600">
                              {selectedFileDetails.questionCount} questions
                            </p>
                          </div>
                          {selectedFileDetails.testTitle && (
                            <div>
                              <p className="text-sm text-gray-600">
                                Test Title
                              </p>
                              <p className="font-medium">
                                {selectedFileDetails.testTitle}
                              </p>
                            </div>
                          )}
                          <div>
                            <p className="text-sm text-gray-600">
                              Uploaded Date
                            </p>
                            <p className="font-medium">
                              {new Date(
                                selectedFileDetails.createdAt
                              ).toLocaleDateString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">File Link</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewFile(selectedFileDetails.url)}
                              className="mt-1"
                            >
                              <FileText className="w-4 h-4 mr-2" />
                              View File
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </CardContent>
              </Card>

              {/* Collections Table */}
              <div className="bg-white rounded-lg border">
                {loading ? (
                  <div className="text-center py-8">
                    <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
                    <p>Loading collections...</p>
                  </div>
                ) : getCollectionsWithDetails().length === 0 ? (
                  <div className="text-center py-8">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600">No collections found</p>
                    <p className="text-sm text-gray-500 mt-2">
                      Generate some MCQs to create collections
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Collection Name
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Questions
                          </th>
                          {/* <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subjects</th> */}
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Difficulties
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Generated By
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Latest Created
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {getCollectionsWithDetails().map((collection) => (
                          <tr
                            key={collection.name}
                            className="hover:bg-gray-50"
                          >
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <span className="text-lg">📁</span>
                                <div>
                                  <div className="text-sm font-medium text-gray-900">
                                    {collection.name.length > 40
                                      ? `${collection.name.substring(0, 40)}...`
                                      : collection.name}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {collection.hasTagsDerived
                                      ? "Tags-based"
                                      : "Topic-based"}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-sm text-gray-900">
                                <div className="font-medium">
                                  {collection.questionCount}
                                </div>
                                <div className="text-xs text-gray-500">
                                  questions
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex flex-wrap gap-1">
                                {Array.from(collection.difficulties).map(
                                  (difficulty) => (
                                    <span
                                      key={difficulty}
                                      className={`text-xs px-2 py-1 rounded ${getDifficultyColor(
                                        difficulty
                                      )}`}
                                    >
                                      {difficulty}
                                    </span>
                                  )
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex flex-wrap gap-1">
                                {Array.from(collection.generators)
                                  .slice(0, 2)
                                  .map((generator) => (
                                    <span
                                      key={generator}
                                      className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded"
                                    >
                                      {generator}
                                    </span>
                                  ))}
                                {Array.from(collection.generators).length >
                                  2 && (
                                  <span className="text-xs text-gray-500">
                                    +
                                    {Array.from(collection.generators).length -
                                      2}{" "}
                                    more
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-sm text-gray-900">
                                {collection.createdDates[0]?.toLocaleDateString() ||
                                  "Unknown"}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const mode =
                                    collection.hasTopicDerived &&
                                    !collection.hasTagsDerived
                                      ? "topic"
                                      : "tags";
                                  const sourceType =
                                    collection.sourceTypes.size === 1
                                      ? Array.from(collection.sourceTypes)[0]
                                      : undefined;
                                  handleViewCollection(collection.name, {
                                    mode,
                                    sourceType,
                                  });
                                }}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <BookOpen className="w-4 h-4 mr-1" />
                                View
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Questions View */
            <div className="space-y-4">
              {/* Filters */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <Filter className="w-5 h-5 mr-2" />
                    Filters
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-8 gap-4">
                    <div>
                      <Input
                        placeholder="Search questions..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <Select
                        value={selectedDifficulty}
                        onValueChange={setSelectedDifficulty}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Difficulty" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Difficulties</SelectItem>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Select
                        value={selectedStatus}
                        onValueChange={setSelectedStatus}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="Draft">Draft</SelectItem>
                          <SelectItem value="Published">Published</SelectItem>
                          <SelectItem value="Archived">Archived</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Select
                        value={selectedCollection}
                        onValueChange={setSelectedCollection}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Collection" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Collections</SelectItem>
                          {getUniqueCollections().map((collection) => (
                            <SelectItem key={collection} value={collection}>
                              {collection.length > 20
                                ? collection.substring(0, 20) + "..."
                                : collection}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Select
                        value={selectedFile}
                        onValueChange={setSelectedFile}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="File Upload" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Files</SelectItem>
                          {availableFiles.map((file) => (
                            <SelectItem key={file.url} value={file.url}>
                              {file.name.length > 25
                                ? file.name.substring(0, 25) + "..."
                                : file.name}{" "}
                              ({file.questionCount})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Button
                        variant="outline"
                        onClick={clearFilters}
                        className="w-full"
                      >
                        Clear Filters
                      </Button>
                    </div>
                    <div>
                      <Button onClick={fetchQuestions} className="w-full">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Refresh
                      </Button>
                    </div>
                  </div>

                  {/* File Details Card */}
                  {selectedFileDetails && (
                    <Card className="mt-4 bg-blue-50 border-blue-200">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center justify-between">
                          <span>📄 File Details</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedFile("all");
                              setSelectedFileDetails(null);
                            }}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">File Name</p>
                            <p className="font-medium">
                              {selectedFileDetails.name}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Source Type</p>
                            <Badge variant="outline">
                              {selectedFileDetails.sourceType}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">
                              Questions Count
                            </p>
                            <p className="font-medium text-blue-600">
                              {selectedFileDetails.questionCount} questions
                            </p>
                          </div>
                          {selectedFileDetails.testTitle && (
                            <div>
                              <p className="text-sm text-gray-600">
                                Test Title
                              </p>
                              <p className="font-medium">
                                {selectedFileDetails.testTitle}
                              </p>
                            </div>
                          )}
                          <div>
                            <p className="text-sm text-gray-600">
                              Uploaded Date
                            </p>
                            <p className="font-medium">
                              {new Date(
                                selectedFileDetails.createdAt
                              ).toLocaleDateString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">File Link</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewFile(selectedFileDetails.url)}
                              className="mt-1"
                            >
                              <FileText className="w-4 h-4 mr-2" />
                              View File
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </CardContent>
              </Card>

              {/* Questions List */}
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8">
                    <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
                    <p>Loading questions...</p>
                  </div>
                ) : filteredQuestions.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-8">
                      <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-600">No questions found</p>
                    </CardContent>
                  </Card>
                ) : (
                  filteredQuestions.map((question) => (
                    <Card
                      key={question._id}
                      className="hover:shadow-md transition-shadow"
                    >
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge
                                className={getStatusColor(question.status)}
                              >
                                {question.status}
                              </Badge>
                              <Badge
                                className={getDifficultyColor(
                                  question.difficulty
                                )}
                              >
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
                            <CardTitle className="text-lg">
                              {question.questionText}
                            </CardTitle>
                          </div>
                          <div className="flex gap-2">
                            {!question.isValidated && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handleValidateQuestion(question._id, true)
                                  }
                                  className="text-green-600 hover:text-green-700"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handleValidateQuestion(question._id, false)
                                  }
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
                            {/* <div className="flex items-center text-sm text-gray-600">
                          <BookOpen className="w-4 h-4 mr-2" />
                          <span><strong>Subject:</strong> {question.subject}</span>
                        </div> */}
                            <div className="flex items-center text-sm text-gray-600">
                              <Target className="w-4 h-4 mr-2" />
                              <span>
                                <strong>Topic:</strong> {question.topic}
                              </span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <User className="w-4 h-4 mr-2" />
                              <span>
                                <strong>Generated by:</strong>{" "}
                                {question.generatedBy.fullName} (
                                {question.generatedBy.role})
                              </span>
                            </div>
                          </div>

                          {/* Collection Tags (fallback to topic when no tags) */}
                          {(() => {
                            const excluded = [
                              "Easy",
                              "Medium",
                              "Hard",
                              "GS1",
                              "GS2",
                              "GS3",
                              "GS4",
                            ];
                            const filteredTags = (question.tags || []).filter(
                              (tag) =>
                                tag.length > 10 && !excluded.includes(tag)
                            );
                            const collectionsToShow =
                              filteredTags.length > 0
                                ? filteredTags
                                : [question.topic].filter(Boolean);
                            return collectionsToShow.length > 0 ? (
                              <div className="pt-2 border-t">
                                <p className="text-sm text-gray-600 mb-2">
                                  <strong>Collections:</strong>
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {collectionsToShow.map(
                                    (collection, index) => (
                                      <button
                                        key={index}
                                        onClick={() =>
                                          handleViewCollection(collection)
                                        }
                                        className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded hover:bg-purple-200 transition-colors cursor-pointer"
                                      >
                                        📁{" "}
                                        {collection.length > 25
                                          ? collection.substring(0, 25) + "..."
                                          : collection}
                                      </button>
                                    )
                                  )}
                                </div>
                              </div>
                            ) : null;
                          })()}

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="flex items-center text-sm text-gray-600">
                              <Calendar className="w-4 h-4 mr-2" />
                              <span>
                                <strong>Created:</strong>{" "}
                                {new Date(
                                  question.createdAt
                                ).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <span>
                                <strong>Source:</strong> {question.sourceType}
                              </span>
                            </div>
                            <div className="flex items-center text-sm text-gray-600">
                              <span>
                                <strong>Usage:</strong>{" "}
                                {question.usageCount || 0} times
                              </span>
                            </div>
                          </div>

                          {/* Explanation */}
                          {question.explanation && (
                            <div className="pt-2 border-t">
                              <p className="text-sm text-gray-600">
                                <strong>Explanation:</strong>{" "}
                                {question.explanation}
                              </p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(currentPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MCQBank;
