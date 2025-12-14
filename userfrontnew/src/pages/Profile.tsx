import { useToast } from '@/hooks/use-toast';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  Mail,
  Phone,
  Target,
  Trash2,
  TrendingUp,
  User,
  XCircle
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';

interface TestResult {
  _id?: string;
  id?: string;
  attemptId: string;
  testId: string;
  testTitle?: string;
  userId: string;
  score?: number;
  percentage: number;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unattempted: number;
  timeTaken: number; // in seconds
  detailedResults: any[];
  completedAt: string;
}

interface UserStats {
  totalAttempts: number;
  averageScore: number;
  bestScore: number;
  totalTimeTaken: number;
  testsCompleted: number;
}

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'profile' | 'attempted' | 'evaluation'>('profile');
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [userStats, setUserStats] = useState<UserStats>({
    totalAttempts: 0,
    averageScore: 0,
    bestScore: 0,
    totalTimeTaken: 0,
    testsCompleted: 0
  });

  // Delete account states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (activeTab === 'attempted' || activeTab === 'evaluation') {
      fetchTestResults();
    }
  }, [activeTab]);

  const fetchTestResults = async () => {
    try {
      setLoading(true);
      const results = await apiService.getUserTestResults();
      setTestResults(results);
      calculateUserStats(results);
    } catch (error) {
      console.error('❌ Failed to fetch test results:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateUserStats = (results: TestResult[]) => {
    if (results.length === 0) return;

    const totalAttempts = results.length;
    const completedTests = results; // All results from API should be completed
    const totalScore = completedTests.reduce((sum, r) => sum + (r.percentage || 0), 0);
    const averageScore = completedTests.length > 0 ? totalScore / completedTests.length : 0;
    const bestScore = Math.max(...completedTests.map(r => r.percentage || 0), 0);
    const totalTimeTaken = results.reduce((sum, r) => sum + (r.timeTaken || 0), 0);

    setUserStats({
      totalAttempts,
      averageScore: Math.round(averageScore * 100) / 100,
      bestScore,
      totalTimeTaken,
      testsCompleted: completedTests.length
    });
  };

  const handlePreviewResult = async (resultId: string) => {
    try {
      const result = await apiService.getTestResult(resultId);
      setSelectedResult(result);
      setActiveTab('evaluation');
    } catch (error) {
      console.error('Failed to fetch test result details:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  // Delete account functions
  const handleDeleteAccount = async () => {
    if (!deletePassword.trim()) {
      setDeleteError('Please enter your password');
      return;
    }

    try {
      setDeleteLoading(true);
      setDeleteError('');
      
      await apiService.deleteAccount(deletePassword);
      
      // Show success message
      toast({
        title: "Account Deleted Successfully",
        description: "Your account and profile have been deleted. You will be redirected to the home page.",
        variant: "success",
        duration: 3000,
      });
      
      // Logout user (this will handle navigation to home page)
      setTimeout(() => {
        logout();
      }, 3000);
      
    } catch (error: any) {
      console.error('Failed to delete account:', error);
      setDeleteError(error.message || 'Failed to delete account. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const resetDeleteModal = () => {
    setShowDeleteModal(false);
    setDeletePassword('');
    setDeleteError('');
    setDeleteLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{user?.name}</h1>
              <p className="text-gray-600">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('profile')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'profile'
                    ? 'border-pink-500 text-pink-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <User className="w-4 h-4 inline mr-2" />
                Profile
              </button>
              <button
                onClick={() => setActiveTab('attempted')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'attempted'
                    ? 'border-pink-500 text-pink-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Award className="w-4 h-4 inline mr-2" />
                Attempted Tests
              </button>
              <button
                onClick={() => setActiveTab('evaluation')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'evaluation'
                    ? 'border-pink-500 text-pink-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <BarChart3 className="w-4 h-4 inline mr-2" />
                Answer Evaluation
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'profile' && (
              <div className="space-y-6">
                {/* User Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <User className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Full Name</p>
                          <p className="font-medium">{user?.name}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Mail className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Email</p>
                          <p className="font-medium">{user?.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Phone className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Mobile</p>
                          <p className="font-medium">{user?.mobile || 'Not provided'}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Calendar className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-sm text-gray-500">Member Since</p>
                          <p className="font-medium">
                            {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Statistics */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Performance Overview</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <Target className="w-5 h-5 text-blue-600" />
                          <div>
                            <p className="text-2xl font-bold text-blue-600">{userStats.totalAttempts}</p>
                            <p className="text-sm text-gray-600">Total Attempts</p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <div>
                            <p className="text-2xl font-bold text-green-600">{userStats.testsCompleted}</p>
                            <p className="text-sm text-gray-600">Completed</p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-yellow-50 p-4 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <TrendingUp className="w-5 h-5 text-yellow-600" />
                          <div>
                            <p className="text-2xl font-bold text-yellow-600">{userStats.averageScore}%</p>
                            <p className="text-sm text-gray-600">Average Score</p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <Award className="w-5 h-5 text-purple-600" />
                          <div>
                            <p className="text-2xl font-bold text-purple-600">{userStats.bestScore}%</p>
                            <p className="text-sm text-gray-600">Best Score</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Danger Zone */}
                <div className="mt-8 p-6 bg-red-50 border border-red-200 rounded-lg">
                  <h3 className="text-lg font-semibold text-red-800 mb-4 flex items-center">
                    <AlertTriangle className="w-5 h-5 mr-2" />
                    Danger Zone
                  </h3>
                  <p className="text-red-700 mb-4">
                    Once you delete your account, there is no going back. Please be certain.
                  </p>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Account</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'attempted' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">Test Attempts History</h3>
                  <div className="text-sm text-gray-500">
                    Total: {testResults.length} attempts
                  </div>
                </div>

                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading test results...</p>
                  </div>
                ) : testResults.length === 0 ? (
                  <div className="text-center py-12">
                    <BookOpen className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600">No test attempts yet</p>
                    <p className="text-sm text-gray-500 mt-2">Start taking tests to see your results here</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {testResults.map((result, index) => (
                      <div key={result._id || result.id || result.attemptId || index} className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                             <div className="flex items-center space-x-3 mb-2">
                               <h4 className="font-semibold text-gray-900">{result.testTitle || `Test #${result.testId}`}</h4>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getScoreBgColor(result.percentage || 0)} ${getScoreColor(result.percentage || 0)}`}>
                                {result.percentage || 0}%
                              </span>
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Completed
                              </span>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                              <div className="flex items-center space-x-1">
                                <Target className="w-4 h-4" />
                                <span>{result.correctAnswers}/{result.totalQuestions} correct</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Clock className="w-4 h-4" />
                                <span>{formatTime(result.timeTaken || 0)}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <BookOpen className="w-4 h-4" />
                                <span>Test ID: {result.testId}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-4 h-4" />
                                <span>{new Date(result.completedAt).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => handlePreviewResult(result._id || result.id || result.attemptId)}
                            className="ml-4 px-3 py-1 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors text-sm flex items-center space-x-1"
                          >
                            <Eye className="w-4 h-4" />
                            <span>Preview</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'evaluation' && (
              <div className="space-y-6">
                {selectedResult ? (
                  <div>
                    <div className="flex justify-between items-center mb-6">
                       <div>
                         <h3 className="text-lg font-semibold text-gray-900">{selectedResult.testTitle || `Test #${selectedResult.testId}`}</h3>
                         <p className="text-gray-600">Detailed Answer Evaluation</p>
                       </div>
                      <button
                        onClick={() => setSelectedResult(null)}
                        className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                      >
                        Back to List
                      </button>
                    </div>

                    {/* Test Summary */}
                    <div className="bg-gray-50 rounded-lg p-6 mb-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className={`text-2xl font-bold ${getScoreColor(selectedResult.percentage || 0)}`}>
                            {selectedResult.percentage || 0}%
                          </div>
                          <div className="text-sm text-gray-600">Final Score</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{selectedResult.correctAnswers}</div>
                          <div className="text-sm text-gray-600">Correct</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-600">{selectedResult.incorrectAnswers}</div>
                          <div className="text-sm text-gray-600">Incorrect</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-gray-600">{selectedResult.unattempted || 0}</div>
                          <div className="text-sm text-gray-600">Unattempted</div>
                        </div>
                      </div>
                    </div>

                    {/* Question-wise Analysis */}
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-gray-900">Question-wise Analysis</h4>
                      {selectedResult.detailedResults?.map((answer: any, index: number) => (
                        <div key={index} className="bg-white border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center space-x-2">
                              <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-medium">
                                Q{index + 1}
                              </span>
                              {answer.isCorrect ? (
                                <CheckCircle className="w-5 h-5 text-green-600" />
                              ) : (
                                <XCircle className="w-5 h-5 text-red-600" />
                              )}
                              <span className={`text-sm font-medium ${answer.isCorrect ? 'text-green-600' : 'text-red-600'}`}>
                                {answer.isCorrect ? 'Correct' : 'Incorrect'}
                              </span>
                            </div>
                            <span className="text-sm text-gray-500">
                              {answer.marks || 0} marks
                            </span>
                          </div>
                          
                          <div className="mb-3">
                            <p className="font-medium text-gray-900 mb-2">{answer.questionText}</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {answer.options?.map((option: any, optIndex: number) => (
                                <div
                                  key={optIndex}
                                  className={`p-2 rounded border text-sm ${
                                    option.isCorrect
                                      ? 'bg-green-50 border-green-200 text-green-800'
                                      : answer.selectedOption === optIndex
                                      ? 'bg-red-50 border-red-200 text-red-800'
                                      : 'bg-gray-50 border-gray-200'
                                  }`}
                                >
                                  <span className="font-medium">{String.fromCharCode(65 + optIndex)}.</span> {option.text}
                                  {option.isCorrect && <CheckCircle className="w-4 h-4 inline ml-2 text-green-600" />}
                                  {answer.selectedOption === optIndex && !option.isCorrect && (
                                    <XCircle className="w-4 h-4 inline ml-2 text-red-600" />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {answer.explanation && (
                            <div className="bg-blue-50 border border-blue-200 rounded p-3">
                              <p className="text-sm text-blue-800">
                                <strong>Explanation:</strong> {answer.explanation}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <BarChart3 className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600">Select a test from "Attempted Tests" to view detailed evaluation</p>
                    <button
                      onClick={() => setActiveTab('attempted')}
                      className="mt-4 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors"
                    >
                      View Attempted Tests
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <AlertTriangle className="w-6 h-6 text-red-600 mr-2" />
              <h3 className="text-lg font-semibold text-red-800">Delete Account</h3>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 mb-4">
                This action cannot be undone. This will permanently delete your account and remove all your data from our servers.
              </p>
              
              <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
                <h4 className="font-medium text-red-800 mb-2">The following data will be deleted:</h4>
                <ul className="text-sm text-red-700 space-y-1">
                  <li>• Your profile and account information</li>
                  <li>• Student record</li>
                </ul>
              </div>
              
              <div className="mb-4">
                <label htmlFor="deletePassword" className="block text-sm font-medium text-gray-700 mb-2">
                  Enter your password to confirm:
                </label>
                <input
                  type="password"
                  id="deletePassword"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Your password"
                />
              </div>
              
              {deleteError && (
                <div className="text-red-600 text-sm mb-4">{deleteError}</div>
              )}
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={resetDeleteModal}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                disabled={deleteLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteLoading || !deletePassword.trim()}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {deleteLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Account</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
