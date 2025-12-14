import QuestionAPI from "@/api/question.api";
import { type Subject } from "@/api/subject.api";
import TestAPI from "@/api/test.api";
import { SubjectSelector } from "@/components/SubjectSelector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle,
  Eye,
  Filter,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";

interface Question {
  _id: string;
  questionText: string;
  type: string;
  subject: string;
  topic: string;
  difficulty: string;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  explanation: string;
  tags: string[];
  marks: number;
}

const TestCreation: React.FC = () => {
  // Test form data
  const [testData, setTestData] = useState({
    title: "",
    description: "",
    subject: "",
    difficulty: "Medium",
    duration: 60,
    instructions: "Read all questions carefully before answering.",
    testType: "Practice",
    isPublic: false,
    maxAttempts: 1,
    showResultImmediately: true,
    allowReview: true,
    allowBacktrack: true
  });

  // Question selection
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>([]);
  const [availableQuestions, setAvailableQuestions] = useState<Question[]>([]);
  const [questionFilters, setQuestionFilters] = useState({
    subject: "all",
    difficulty: "all",
    search: "",
    collection: "all"
  });
  const [selectedSubjectObj, setSelectedSubjectObj] = useState<Subject | null>(null);

  // Handle subject selection
  const handleSubjectSelect = (subject: Subject) => {
    setSelectedSubjectObj(subject);
    setQuestionFilters(prev => ({ ...prev, subject: subject.name }));
  };

  // UI state
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);

  const queryClient = useQueryClient();

  // Fetch available questions
  const { data: questionsData, isLoading: questionsLoading, refetch: refetchQuestions } = useQuery({
    queryKey: ['my-questions', questionFilters],
    queryFn: async () => {
      const filters: any = {};
      if (questionFilters.subject !== 'all') filters.subject = questionFilters.subject;
      if (questionFilters.difficulty !== 'all') filters.difficulty = questionFilters.difficulty;
      if (questionFilters.search) filters.search = questionFilters.search;
      if (questionFilters.collection !== 'all') filters.tags = questionFilters.collection;
      
      const response = await QuestionAPI.getMyQuestions(filters);
      return response.data?.data?.questions || response.data?.questions || [];
    }
  });

  useEffect(() => {
    if (questionsData) {
      setAvailableQuestions(questionsData);
    }
  }, [questionsData]);

  // Check for edit mode on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('editId');
    if (editId) {
      setEditingTestId(editId);
      loadTestForEditing(editId);
    }
  }, []);

  // Function to load test data for editing
  const loadTestForEditing = async (testId: string) => {
    try {
      setLoading(true);
      const response = await TestAPI.getTestById(testId);
      const test = response.data?.data || response.data;
      
      // Populate form with existing test data
      setTestData({
        title: test.title || "",
        description: test.description || "",
        subject: test.subject || "",
        difficulty: test.difficulty || "Medium",
        duration: test.duration || 60,
        instructions: test.instructions || "Read all questions carefully before answering.",
        testType: test.testType || "Practice",
        isPublic: test.isPublic || false,
        maxAttempts: test.maxAttempts || 1,
        showResultImmediately: test.showResultImmediately !== false,
        allowReview: test.allowReview !== false,
        allowBacktrack: test.allowBacktrack !== false
      });

      // If test has questions, we'll need to load them
      if (test.questions && test.questions.length > 0) {
        // Extract question IDs and load the questions
        const questionIds = test.questions.map((q: any) => q.question._id || q.question);
        // For now, we'll set the current step to review since we have an existing test
        setCurrentStep(3);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Failed to load test for editing:', error);
      toast.error('Failed to load test data');
      setLoading(false);
    }
  };

  // Create test mutation
  const { mutate: createTest, isPending: isCreating } = useMutation({
    mutationFn: TestAPI.createTest,
    onSuccess: (response) => {
      toast.success("Test created successfully!");
      queryClient.invalidateQueries({ queryKey: ["my-tests"] });
      // Redirect to test management or preview
      window.location.href = `/test-preview/${response.data.data._id}`;
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to create test");
    },
  });

  // Create and start test mutation
  const { mutate: createAndStartTest, isPending: isCreatingAndStarting } = useMutation({
    mutationFn: TestAPI.createTest,
    onSuccess: (response) => {
      const createdTest = response.data?.data || response.data;
      toast.success("Test created! Opening test window...");
      queryClient.invalidateQueries({ queryKey: ["my-tests"] });
      
      // Redirect to userfront quiz attempt page
      const userfrontUrl = import.meta.env.VITE_USERFRONT_URL || 'http://localhost:5001';
      const testUrl = `${userfrontUrl}/quiz-attempt?testId=${createdTest._id}`;
      window.open(testUrl, '_blank');
      
      // Optionally redirect to test management
      setTimeout(() => {
        window.location.href = '/mcq-bank';
      }, 1000);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to create test");
    },
  });

  const handleQuestionSelect = (question: Question, selected: boolean) => {
    if (selected) {
      setSelectedQuestions(prev => [...prev, question]);
    } else {
      setSelectedQuestions(prev => prev.filter(q => q._id !== question._id));
    }
  };

  const handleSelectAllQuestions = () => {
    const unselectedQuestions = availableQuestions.filter(
      q => !selectedQuestions.find(sq => sq._id === q._id)
    );
    setSelectedQuestions(prev => [...prev, ...unselectedQuestions]);
  };

  const handleDeselectAllQuestions = () => {
    setSelectedQuestions([]);
  };

  const handleRemoveSelectedQuestion = (questionId: string) => {
    setSelectedQuestions(prev => prev.filter(q => q._id !== questionId));
  };

  // Function to start an existing test
  const handleStartExistingTest = (testId: string) => {
    const userfrontUrl = import.meta.env.VITE_USERFRONT_URL || 'http://localhost:5001';
    const testUrl = `${userfrontUrl}/quiz-attempt?testId=${testId}`;
    window.open(testUrl, '_blank');
    toast.success('Opening test in new window...');
  };

  const handleCreateTest = (startImmediately = false) => {
    if (!testData.title.trim()) {
      toast.error("Please enter a test title");
      return;
    }

    if (!testData.subject) {
      toast.error("Please select a subject");
      return;
    }

    if (selectedQuestions.length === 0) {
      toast.error("Please select at least one question");
      return;
    }

    const testPayload = {
      ...testData,
      questions: selectedQuestions.map(q => q._id),
      topics: [...new Set(selectedQuestions.map(q => q.topic))],
      totalQuestions: selectedQuestions.length,
      totalMarks: selectedQuestions.reduce((sum, q) => sum + (q.marks || 2), 0)
    };

    if (startImmediately) {
      createAndStartTest(testPayload);
    } else {
      createTest(testPayload);
    }
  };

  const getTotalMarks = () => {
    return selectedQuestions.reduce((sum, q) => sum + (q.marks || 2), 0);
  };

  const getSubjectDistribution = () => {
    const distribution: { [key: string]: number } = {};
    selectedQuestions.forEach(q => {
      distribution[q.subject] = (distribution[q.subject] || 0) + 1;
    });
    return distribution;
  };

  const getDifficultyDistribution = () => {
    const distribution: { [key: string]: number } = {};
    selectedQuestions.forEach(q => {
      distribution[q.difficulty] = (distribution[q.difficulty] || 0) + 1;
    });
    return distribution;
  };

  const getUniqueCollections = () => {
    const collections = new Set<string>();
    availableQuestions.forEach(question => {
      question.tags?.forEach(tag => {
        if (tag.length > 10 && !['Easy', 'Medium', 'Hard', 'GS1', 'GS2', 'GS3', 'GS4'].includes(tag)) {
          collections.add(tag);
        }
      });
    });
    return Array.from(collections).sort();
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      <div className="flex items-center space-x-4">
        {[1, 2, 3].map((step) => (
          <div key={step} className="flex items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep >= step
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {step}
            </div>
            {step < 3 && (
              <div
                className={`w-16 h-1 mx-2 ${
                  currentStep > step ? "bg-blue-600" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderStep1 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <BookOpen className="w-5 h-5 mr-2" />
          Test Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Test Title *</label>
            <Input
              value={testData.title}
              onChange={(e) => setTestData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter test title..."
              className="w-full"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Description</label>
            <Textarea
              value={testData.description}
              onChange={(e) => setTestData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter test description..."
              className="w-full"
              rows={3}
            />
          </div>

          <div>
            <SubjectSelector
              onSubjectSelect={handleSubjectSelect}
              selectedSubject={selectedSubjectObj}
              placeholder="Select Subject"
              required={true}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Difficulty</label>
            <Select
              value={testData.difficulty}
              onValueChange={(value) => setTestData(prev => ({ ...prev, difficulty: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Easy">Easy</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Hard">Hard</SelectItem>
                <SelectItem value="Mixed">Mixed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Duration (minutes) *</label>
            <Input
              type="number"
              value={testData.duration}
              onChange={(e) => setTestData(prev => ({ ...prev, duration: parseInt(e.target.value) || 60 }))}
              min="1"
              max="300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Test Type</label>
            <Select
              value={testData.testType}
              onValueChange={(value) => setTestData(prev => ({ ...prev, testType: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Practice">Practice</SelectItem>
                <SelectItem value="Mock">Mock Test</SelectItem>
                <SelectItem value="Assessment">Assessment</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Instructions</label>
            <Textarea
              value={testData.instructions}
              onChange={(e) => setTestData(prev => ({ ...prev, instructions: e.target.value }))}
              placeholder="Enter test instructions..."
              className="w-full"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={() => setCurrentStep(2)}>
            Next: Select Questions
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      {/* Question Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filter Questions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="Search questions..."
                value={questionFilters.search}
                onChange={(e) => setQuestionFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
            <div>
              <SubjectSelector
                onSubjectSelect={handleSubjectSelect}
                selectedSubject={selectedSubjectObj}
                placeholder="All Subjects"
                className="w-full"
              />
            </div>
            <div>
              <Select
                value={questionFilters.difficulty}
                onValueChange={(value) => setQuestionFilters(prev => ({ ...prev, difficulty: value }))}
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
                value={questionFilters.collection}
                onValueChange={(value) => setQuestionFilters(prev => ({ ...prev, collection: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Collection" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Collections</SelectItem>
                  {getUniqueCollections().map((collection) => (
                    <SelectItem key={collection} value={collection}>
                      {collection.length > 20 ? collection.substring(0, 20) + '...' : collection}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button variant="outline" onClick={handleSelectAllQuestions}>
              Select All Visible
            </Button>
            <Button variant="outline" onClick={handleDeselectAllQuestions}>
              Deselect All
            </Button>
            <Button variant="outline" onClick={() => refetchQuestions()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Selected Questions Summary */}
      {selectedQuestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <CheckCircle className="w-5 h-5 mr-2" />
                Selected Questions ({selectedQuestions.length})
              </span>
              <Badge className="bg-blue-100 text-blue-800">
                Total Marks: {getTotalMarks()}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <p className="text-sm font-medium mb-2">Subject Distribution:</p>
                <div className="space-y-1">
                  {Object.entries(getSubjectDistribution()).map(([subject, count]) => (
                    <div key={subject} className="flex justify-between text-sm">
                      <span>{subject}:</span>
                      <span>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Difficulty Distribution:</p>
                <div className="space-y-1">
                  {Object.entries(getDifficultyDistribution()).map(([difficulty, count]) => (
                    <div key={difficulty} className="flex justify-between text-sm">
                      <span>{difficulty}:</span>
                      <span>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Estimated Duration:</p>
                <p className="text-sm">{Math.ceil(selectedQuestions.length * 1.5)} minutes</p>
              </div>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-2">
              {selectedQuestions.map((question) => (
                <div key={question._id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm truncate flex-1">
                    {question.questionText.substring(0, 80)}...
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRemoveSelectedQuestion(question._id)}
                    className="ml-2"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Available Questions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Search className="w-5 h-5 mr-2" />
            Available Questions ({availableQuestions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {questionsLoading ? (
            <div className="text-center py-8">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
              <p>Loading questions...</p>
            </div>
          ) : availableQuestions.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600">No questions found</p>
              <p className="text-sm text-gray-500 mt-2">
                Generate some MCQs first or adjust your filters
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {availableQuestions.map((question) => {
                const isSelected = selectedQuestions.find(q => q._id === question._id);
                return (
                  <div
                    key={question._id}
                    className={`p-4 border rounded-lg ${
                      isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 flex-1">
                        <Checkbox
                          checked={!!isSelected}
                          onCheckedChange={(checked) => handleQuestionSelect(question, !!checked)}
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-blue-100 text-blue-800 text-xs">
                              {question.subject}
                            </Badge>
                            <Badge className="bg-gray-100 text-gray-800 text-xs">
                              {question.difficulty}
                            </Badge>
                            <Badge className="bg-green-100 text-green-800 text-xs">
                              {question.marks || 2} marks
                            </Badge>
                          </div>
                          <p className="text-sm font-medium mb-2">
                            {question.questionText}
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                            {question.options.map((option, index) => (
                              <div
                                key={index}
                                className={`text-xs p-1 rounded ${
                                  option.isCorrect
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-gray-100 text-gray-600'
                                }`}
                              >
                                {String.fromCharCode(65 + index)}. {option.text}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setCurrentStep(1)}>
          Back: Test Details
        </Button>
        <Button 
          onClick={() => setCurrentStep(3)}
          disabled={selectedQuestions.length === 0}
        >
          Next: Review & Create
        </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Eye className="w-5 h-5 mr-2" />
          Review & Create Test
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Test Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-medium mb-3">Test Details</h3>
            <div className="space-y-2 text-sm">
              <div><strong>Title:</strong> {testData.title}</div>
              <div><strong>Subject:</strong> {testData.subject}</div>
              <div><strong>Difficulty:</strong> {testData.difficulty}</div>
              <div><strong>Duration:</strong> {testData.duration} minutes</div>
              <div><strong>Type:</strong> {testData.testType}</div>
              <div><strong>Questions:</strong> {selectedQuestions.length}</div>
              <div><strong>Total Marks:</strong> {getTotalMarks()}</div>
            </div>
          </div>

          <div>
            <h3 className="font-medium mb-3">Test Settings</h3>
            <div className="space-y-2 text-sm">
              <div><strong>Max Attempts:</strong> {testData.maxAttempts}</div>
              <div><strong>Show Results:</strong> {testData.showResultImmediately ? 'Immediately' : 'After review'}</div>
              <div><strong>Allow Review:</strong> {testData.allowReview ? 'Yes' : 'No'}</div>
              <div><strong>Allow Backtrack:</strong> {testData.allowBacktrack ? 'Yes' : 'No'}</div>
              <div><strong>Visibility:</strong> {testData.isPublic ? 'Public' : 'Private'}</div>
            </div>
          </div>
        </div>

        {/* Advanced Settings */}
        <div>
          <h3 className="font-medium mb-3">Advanced Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={testData.isPublic}
                onCheckedChange={(checked) => setTestData(prev => ({ ...prev, isPublic: !!checked }))}
              />
              <label className="text-sm">Make test public</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={testData.showResultImmediately}
                onCheckedChange={(checked) => setTestData(prev => ({ ...prev, showResultImmediately: !!checked }))}
              />
              <label className="text-sm">Show results immediately</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={testData.allowReview}
                onCheckedChange={(checked) => setTestData(prev => ({ ...prev, allowReview: !!checked }))}
              />
              <label className="text-sm">Allow answer review</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={testData.allowBacktrack}
                onCheckedChange={(checked) => setTestData(prev => ({ ...prev, allowBacktrack: !!checked }))}
              />
              <label className="text-sm">Allow backtracking</label>
            </div>
          </div>
        </div>

        {/* Question Distribution */}
        <div>
          <h3 className="font-medium mb-3">Question Distribution</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium mb-2">By Subject:</p>
              {Object.entries(getSubjectDistribution()).map(([subject, count]) => (
                <div key={subject} className="flex justify-between text-sm mb-1">
                  <span>{subject}:</span>
                  <Badge className="bg-blue-100 text-blue-800">{count}</Badge>
                </div>
              ))}
            </div>
            <div>
              <p className="text-sm font-medium mb-2">By Difficulty:</p>
              {Object.entries(getDifficultyDistribution()).map(([difficulty, count]) => (
                <div key={difficulty} className="flex justify-between text-sm mb-1">
                  <span>{difficulty}:</span>
                  <Badge className="bg-gray-100 text-gray-800">{count}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-between">
          <Button variant="outline" onClick={() => setCurrentStep(2)}>
            Back: Select Questions
          </Button>
          <div className="space-x-2">
            <Button
              variant="outline"
              onClick={() => handleCreateTest(false)}
              disabled={isCreating || isCreatingAndStarting}
            >
              {isCreating ? (
                <>
                  <Save className="w-4 h-4 mr-2 animate-spin" />
                  Saving Draft...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save as Draft
                </>
              )}
            </Button>
            <Button
              onClick={() => handleCreateTest(false)}
              disabled={isCreating || isCreatingAndStarting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isCreating ? (
                <>
                  <Send className="w-4 h-4 mr-2 animate-spin" />
                  Creating Test...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Create Test
                </>
              )}
            </Button>
            <Button
              onClick={() => handleCreateTest(true)}
              disabled={isCreating || isCreatingAndStarting}
              className="bg-green-600 hover:bg-green-700"
            >
              {isCreatingAndStarting ? (
                <>
                  <BookOpen className="w-4 h-4 mr-2 animate-spin" />
                  Starting Test...
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4 mr-2" />
                  {editingTestId ? 'Update & Start Test' : 'Create & Start Test'}
                </>
              )}
            </Button>
            {editingTestId && (
              <Button
                onClick={() => handleStartExistingTest(editingTestId)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Start Current Test
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading test data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-6 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {editingTestId ? 'Edit Test' : 'Create New Test'}
              </h1>
              <p className="text-gray-600">
                {editingTestId 
                  ? 'Modify your existing test or start it immediately'
                  : 'Create a test by selecting questions from your MCQ bank'
                }
              </p>
            </div>
            {editingTestId && (
              <div className="flex gap-2">
                <Button
                  onClick={() => handleStartExistingTest(editingTestId)}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <BookOpen className="w-4 h-4 mr-2" />
                  Start This Test
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.location.href = '/mcq-bank'}
                >
                  Back to Tests
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Step Content */}
        <div className="mb-8">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
        </div>

        {/* Floating Start Test Button for Edit Mode */}
        {editingTestId && (
          <div className="fixed bottom-6 right-6 z-50">
            <Button
              onClick={() => handleStartExistingTest(editingTestId)}
              className="bg-green-600 hover:bg-green-700 text-white shadow-lg rounded-full px-6 py-3"
              size="lg"
            >
              <BookOpen className="w-5 h-5 mr-2" />
              Start Test
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestCreation;
