import { AlertCircle, BookOpen, ChevronDown, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { subjectService, type Subject } from '../services/subjectService';

interface SubjectSelectorProps {
  onSubjectSelect: (subject: Subject) => void;
  selectedSubject?: Subject | null;
  placeholder?: string;
  className?: string;
  showError?: boolean;
  required?: boolean;
  errorMessage?: string;
}

export default function SubjectSelector({
  onSubjectSelect,
  selectedSubject,
  placeholder = "Select a subject",
  className = "",
  showError = false,
  // required = false,
  errorMessage
}: SubjectSelectorProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Load subjects on component mount
  useEffect(() => {
    const loadSubjects = async () => {
      try {
        setLoading(true);
        setError(null);
        const activeSubjects = await subjectService.getActiveSubjects();
        setSubjects(activeSubjects);
        
        // If no subjects found, show error
        if (activeSubjects.length === 0) {
          setError("No subjects available. Please contact administrator.");
        }
      } catch (error) {
        console.error('Failed to load subjects:', error);
        setError("Failed to load subjects. Using default options.");
        
        // Use fallback subjects
        const fallbackSubjects = subjectService.getFallbackSubjects();
        setSubjects(fallbackSubjects);
      } finally {
        setLoading(false);
      }
    };

    loadSubjects();
  }, []);

  // Filter subjects based on search term
  const filteredSubjects = subjects.filter(subject =>
    subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    subject.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (subject.description && subject.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSubjectClick = (subject: Subject) => {
    onSubjectSelect(subject);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-4 py-3 bg-slate-700/50 border rounded-lg shadow-sm hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
          showError || error || errorMessage ? 'border-red-500' : 'border-slate-600'
        }`}
      >
        <div className="flex items-center space-x-3 bg-slate-700/50">
          <BookOpen className="h-5 w-5 text-gray-500" />
          <span className="text-left">
            {selectedSubject ? (
              <div>
                <div className="font-medium">{selectedSubject.name}</div>
                <div className="text-sm text-gray-500">{selectedSubject.code}</div>
              </div>
            ) : (
              <span className="text-gray-500">{placeholder}</span>
            )}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
          {error && <AlertCircle className="h-4 w-4 text-yellow-500" />}
          <ChevronDown className={`h-5 w-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Error Message */}
      {error && (
        <div className="mt-1 text-sm text-yellow-600 flex items-center space-x-1">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="mt-1 text-sm text-red-400">
          {errorMessage}
        </div>
      )}

      {/* Required Indicator */}
      {/* {required && !selectedSubject && !errorMessage && (
        <div className="mt-1 text-sm text-red-600">
          Please select a subject
        </div>
      )} */}

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
          {/* Search Input */}
          <div className="p-3 border-b border-gray-200">
            <input
              type="text"
              placeholder="Search subjects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Subjects List */}
          <div className="max-h-48 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                <span className="ml-2 text-gray-500">Loading subjects...</span>
              </div>
            ) : filteredSubjects.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-500">
                {searchTerm ? 'No subjects found matching your search.' : 'No subjects available.'}
              </div>
            ) : (
              filteredSubjects.map((subject) => (
                <button
                  key={subject._id}
                  type="button"
                  onClick={() => handleSubjectClick(subject)}
                  className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                    selectedSubject?._id === subject._id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{subject.name}</div>
                      <div className="text-sm text-gray-500">{subject.code}</div>
                      {subject.description && (
                        <div className="text-xs text-gray-400 mt-1 truncate">
                          {subject.description}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-gray-400">
                      {subject.questionCount > 0 && (
                        <span>{subject.questionCount} questions</span>
                      )}
                      {subject.testCount > 0 && (
                        <span>{subject.testCount} tests</span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
