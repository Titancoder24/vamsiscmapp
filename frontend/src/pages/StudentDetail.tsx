import StudentAPI from "@/api/student.api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Calendar, Clock, FileText, FileUp, Image as ImageIcon, Loader2, TrendingUp, Type } from "lucide-react";
import { toast } from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";

interface TestCreated {
  _id: string;
  testId: string;
  title: string;
  topics: string[];
  difficulty: string;
  sourceType: string;
  uploadedFileInfo?: {
    name: string;
    url: string;
  };
  totalQuestions: number;
  duration: number;
  createdAt: string;
}

interface TestAttempt {
  _id: string;
  attemptId: string;
  test: {
    _id: string;
    testId: string;
    title: string;
    topics: string[];
    difficulty: string;
    sourceType: string;
    uploadedFileInfo?: {
      name: string;
      url: string;
    };
  };
  status: string;
  startTime: string;
  endTime?: string;
  submittedAt?: string;
  totalMarksObtained: number;
  percentage: number;
  correctAnswers: number;
  incorrectAnswers: number;
  skippedQuestions: number;
  totalTimeSpent: number;
}

interface AnswerEvaluation {
  _id: string;
  evaluationId: string;
  subject: string;
  topic: string;
  question: string;
  answerText: string;
  difficulty: string;
  score: number;
  totalMarks: number;
  feedback: string;
  createdAt: string;
}

interface StudentActivityData {
  student: {
    id: string;
    studentId: string;
    fullName: string;
    email: string;
    course: string;
    batch: string;
    status: string;
  };
  mcqActivity: {
    testsCreated: TestCreated[];
    testAttempts: TestAttempt[];
    stats: {
      totalTests: number;
      totalAttempts: number;
      completedAttempts: number;
      averageScore: number;
      topicsCovered: string[];
      sourceTypes: {
        text: number;
        pdf: number;
        image: number;
      };
    };
  };
  answerEvaluations: {
    evaluations: AnswerEvaluation[];
    stats: {
      totalEvaluations: number;
      averageScore: number;
      subjectsCovered: string[];
      topicsCovered: string[];
    };
  };
  bookmarks: {
    count: number;
    items: Array<{
      bookmarkId: string;
      itemId: string;
      itemType: string;
      title: string;
      url?: string;
      tags: string[];
      date: string;
      createdAt: string;
    }>;
    total: number;
  };
}

const StudentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading, isError, error } = useQuery<StudentActivityData>({
    queryKey: ["studentActivity", id],
    queryFn: async () => {
      const response = await StudentAPI.getStudentActivity(id!);
      return response.data.data;
    },
    enabled: !!id,
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 401) {
        return false;
      }
      return failureCount < 2;
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (isError) {
    toast.error("Failed to load student activity data");
    return (
      <div className="p-6">
        <Button variant="outline" onClick={() => navigate("/user")} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Students
        </Button>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-red-600">Error loading student data. Please try again.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const { student, mcqActivity, answerEvaluations } = data;

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  const getSourceTypeIcon = (sourceType: string) => {
    switch (sourceType) {
      case 'PDF':
        return <FileUp className="w-4 h-4" />;
      case 'Image':
        return <ImageIcon className="w-4 h-4" />;
      default:
        return <Type className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed':
      case 'Submitted':
        return 'bg-green-100 text-green-600';
      case 'In Progress':
        return 'bg-blue-100 text-blue-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <Button variant="outline" onClick={() => navigate("/user")} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Students
        </Button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{student.fullName}</h1>
            <p className="text-gray-600 mt-1">{student.email} • {student.studentId}</p>
            <div className="flex gap-2 mt-2">
              <Badge variant="outline">{student.course}</Badge>
              <Badge variant="outline">Batch {student.batch}</Badge>
              <Badge className={student.status === 'Active' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}>
                {student.status}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>MCQ Tests Created</CardDescription>
            <CardTitle className="text-2xl">{mcqActivity.stats.totalTests}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Test Attempts</CardDescription>
            <CardTitle className="text-2xl">{mcqActivity.stats.totalAttempts}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Score</CardDescription>
            <CardTitle className="text-2xl">
              {mcqActivity.stats.averageScore > 0 ? `${mcqActivity.stats.averageScore.toFixed(1)}%` : 'N/A'}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Answer Evaluations</CardDescription>
            <CardTitle className="text-2xl">{answerEvaluations.stats.totalEvaluations}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>RSS Bookmarks</CardDescription>
            <CardTitle className="text-2xl">{data.bookmarks.count}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="details" className="space-y-2 w-full">
        <TabsList className="w-full justify-between">
          <TabsTrigger className="w-1/4" value="details">Student Details</TabsTrigger>
          <TabsTrigger className="w-1/4" value="mcq">MCQ Activity</TabsTrigger>
          <TabsTrigger className="w-1/4" value="evaluations">Answer Evaluations</TabsTrigger>
          <TabsTrigger className="w-1/4" value="bookmarks">Bookmarks</TabsTrigger>
        </TabsList>

        {/* Student Details Tab */}
        <TabsContent value="details" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Student Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Full Name</p>
                  <p className="font-medium">{student.fullName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-medium">{student.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Student ID</p>
                  <p className="font-medium">{student.studentId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Course</p>
                  <p className="font-medium">{student.course}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Batch</p>
                  <p className="font-medium">{student.batch}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <Badge className={student.status === 'Active' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}>
                    {student.status}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* MCQ Stats */}
          <Card>
            <CardHeader>
              <CardTitle>MCQ Activity Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total Tests Created</p>
                  <p className="text-2xl font-bold text-purple-600">{mcqActivity.stats.totalTests}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Attempts</p>
                  <p className="text-2xl font-bold text-blue-600">{mcqActivity.stats.totalAttempts}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-green-600">{mcqActivity.stats.completedAttempts}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Average Score</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {mcqActivity.stats.averageScore > 0 ? `${mcqActivity.stats.averageScore.toFixed(1)}%` : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm text-gray-600 mb-2">Source Types</p>
                <div className="flex gap-2">
                  <Badge variant="outline">
                    <Type className="w-3 h-3 mr-1" />
                    Text: {mcqActivity.stats.sourceTypes.text}
                  </Badge>
                  <Badge variant="outline">
                    <FileUp className="w-3 h-3 mr-1" />
                    PDF: {mcqActivity.stats.sourceTypes.pdf}
                  </Badge>
                  <Badge variant="outline">
                    <ImageIcon className="w-3 h-3 mr-1" />
                    Image: {mcqActivity.stats.sourceTypes.image}
                  </Badge>
                </div>
              </div>
              {mcqActivity.stats.topicsCovered.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Topics Covered</p>
                  <div className="flex flex-wrap gap-2">
                    {mcqActivity.stats.topicsCovered.map((topic, index) => (
                      <Badge key={index} variant="secondary">{topic}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Answer Evaluation Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Answer Evaluation Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total Evaluations</p>
                  <p className="text-2xl font-bold text-purple-600">{answerEvaluations.stats.totalEvaluations}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Average Score</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {answerEvaluations.stats.averageScore > 0 ? `${answerEvaluations.stats.averageScore.toFixed(1)}` : 'N/A'}
                  </p>
                </div>
              </div>
              {answerEvaluations.stats.subjectsCovered.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Subjects Covered</p>
                  <div className="flex flex-wrap gap-2">
                    {answerEvaluations.stats.subjectsCovered.map((subject, index) => (
                      <Badge key={index} variant="secondary">{subject}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* MCQ Activity Tab */}
        <TabsContent value="mcq" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Tests Created */}
            <Card>
              <CardHeader>
                <CardTitle>Tests Created ({mcqActivity.testsCreated.length})</CardTitle>
                <CardDescription>MCQ tests generated by this student</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {mcqActivity.testsCreated.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No tests created yet</p>
                  ) : (
                    mcqActivity.testsCreated.map((test) => (
                      <div key={test._id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium">{test.title}</h4>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline">{test.difficulty}</Badge>
                              <Badge variant="outline" className="flex items-center gap-1">
                                {getSourceTypeIcon(test.sourceType)}
                                {test.sourceType}
                              </Badge>
                              {test.uploadedFileInfo && (
                                <Badge variant="outline" className="text-xs">
                                  {test.uploadedFileInfo.name}
                                </Badge>
                              )}
                            </div>
                            {test.topics && test.topics.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {test.topics.slice(0, 3).map((topic, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs">{topic}</Badge>
                                ))}
                                {test.topics.length > 3 && (
                                  <Badge variant="outline" className="text-xs">+{test.topics.length - 3}</Badge>
                                )}
                              </div>
                            )}
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                {test.totalQuestions} questions
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {test.duration} min
                              </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">
                              <Calendar className="w-3 h-3 inline mr-1" />
                              {formatDate(test.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Test Attempts */}
            <Card>
              <CardHeader>
                <CardTitle>Test Attempts ({mcqActivity.testAttempts.length})</CardTitle>
                <CardDescription>Tests attempted by this student</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {mcqActivity.testAttempts.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No test attempts yet</p>
                  ) : (
                    mcqActivity.testAttempts.map((attempt) => (
                      <div key={attempt._id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium">{attempt.test?.title || 'Unknown Test'}</h4>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge className={getStatusColor(attempt.status)}>{attempt.status}</Badge>
                              {attempt.percentage !== null && attempt.percentage !== undefined && (
                                <Badge variant="outline" className="flex items-center gap-1">
                                  <TrendingUp className="w-3 h-3" />
                                  {attempt.percentage.toFixed(1)}%
                                </Badge>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                              <div>
                                <span className="text-gray-600">Correct:</span>
                                <span className="font-medium text-green-600 ml-1">{attempt.correctAnswers}</span>
                              </div>
                              <div>
                                <span className="text-gray-600">Incorrect:</span>
                                <span className="font-medium text-red-600 ml-1">{attempt.incorrectAnswers}</span>
                              </div>
                              <div>
                                <span className="text-gray-600">Skipped:</span>
                                <span className="font-medium text-gray-600 ml-1">{attempt.skippedQuestions}</span>
                              </div>
                              <div>
                                <span className="text-gray-600">Time:</span>
                                <span className="font-medium ml-1">{Math.round(attempt.totalTimeSpent / 60)} min</span>
                              </div>
                            </div>
                            {attempt.submittedAt && (
                              <p className="text-xs text-gray-400 mt-2">
                                <Calendar className="w-3 h-3 inline mr-1" />
                                Submitted: {formatDate(attempt.submittedAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Answer Evaluations Tab */}
        <TabsContent value="evaluations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Answer Evaluations ({answerEvaluations.evaluations.length})</CardTitle>
              <CardDescription>Answer writing evaluations submitted by this student</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {answerEvaluations.evaluations.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No answer evaluations yet</p>
                ) : (
                  answerEvaluations.evaluations.map((evaluation) => (
                    <div key={evaluation._id} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline">{evaluation.subject}</Badge>
                            {evaluation.topic && <Badge variant="secondary">{evaluation.topic}</Badge>}
                            <Badge variant="outline">{evaluation.difficulty}</Badge>
                            {evaluation.score !== null && evaluation.score !== undefined && (
                              <Badge className="bg-blue-100 text-blue-600">
                                Score: {evaluation.score}/{evaluation.totalMarks}
                              </Badge>
                            )}
                          </div>
                          {evaluation.question && (
                            <p className="text-sm font-medium mb-2 line-clamp-2">{evaluation.question}</p>
                          )}
                          {evaluation.answerText && (
                            <p className="text-sm text-gray-600 line-clamp-3 mb-2">{evaluation.answerText}</p>
                          )}
                          {evaluation.feedback && (
                            <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                              <p className="font-medium text-blue-900 mb-1">Feedback:</p>
                              <p className="text-blue-800 line-clamp-2">{evaluation.feedback}</p>
                            </div>
                          )}
                          <p className="text-xs text-gray-400 mt-2">
                            <Calendar className="w-3 h-3 inline mr-1" />
                            {formatDate(evaluation.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bookmarks Tab */}
        <TabsContent value="bookmarks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>RSS Feed Bookmarks ({data.bookmarks.count})</CardTitle>
              <CardDescription>Bookmarked RSS feed items by this student</CardDescription>
            </CardHeader>
            <CardContent>
              {data.bookmarks.count === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No bookmarks found</p>
                  <p className="text-sm text-gray-500 mt-2">
                    This student hasn't bookmarked any RSS feed items yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.bookmarks.items.map((bookmark) => (
                      <div key={bookmark.bookmarkId} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-medium line-clamp-2 flex-1">{bookmark.title}</h4>
                          <Badge variant="outline" className="ml-2">{bookmark.itemType}</Badge>
                        </div>
                        {bookmark.tags && bookmark.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {bookmark.tags.slice(0, 3).map((tag, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">{tag}</Badge>
                            ))}
                            {bookmark.tags.length > 3 && (
                              <Badge variant="outline" className="text-xs">+{bookmark.tags.length - 3}</Badge>
                            )}
                          </div>
                        )}
                        {bookmark.url && (
                          <a
                            href={bookmark.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                          >
                            View Article
                          </a>
                        )}
                        <p className="text-xs text-gray-400 mt-2">
                          <Calendar className="w-3 h-3 inline mr-1" />
                          {formatDate(bookmark.date || bookmark.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                  {data.bookmarks.count > data.bookmarks.items.length && (
                    <div className="text-center text-sm text-gray-500 pt-4">
                      Showing {data.bookmarks.items.length} of {data.bookmarks.count} bookmarks
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default StudentDetail;

