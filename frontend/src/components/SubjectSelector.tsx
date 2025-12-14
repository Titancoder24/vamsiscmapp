import { AlertCircle, BookOpen, ChevronDown, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { subjectAPI, type Subject } from '../api/subject.api';

interface SubjectSelectorProps {
  onSubjectSelect: (subject: Subject) => void;
  selectedSubject?: Subject | null;
  placeholder?: string;
  className?: string;
  showError?: boolean;
  required?: boolean;
  disabled?: boolean;
}

export const SubjectSelector = ({
  onSubjectSelect,
  selectedSubject,
  placeholder = "Select a subject",
  className = "",
  showError = false,
  required = false,
  disabled = false
}: SubjectSelectorProps) => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadSubjects();
  }, []);

  const loadSubjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const activeSubjects = await subjectAPI.getActiveSubjects();
      setSubjects(activeSubjects);
    } catch (err) {
      console.error('Failed to load subjects:', err);
      setError('Failed to load subjects. Using fallback options.');
      // Use fallback subjects
      setSubjects(subjectAPI.getFallbackSubjects());
    } finally {
      setLoading(false);
    }
  };

  const filteredSubjects = subjects.filter(subject =>
    subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    subject.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubjectClick = (subject: Subject) => {
    onSubjectSelect(subject);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleToggle = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  return (
    <div className={`relative ${className}`}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Subject {required && <span className="text-red-500">*</span>}
      </label>
      
      <div className="relative">
        <button
          type="button"
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className={`
            w-full px-4 py-3 text-left bg-white border rounded-lg shadow-sm
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
            transition-colors duration-200
            ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'cursor-pointer hover:border-gray-400'}
            ${showError ? 'border-red-500' : 'border-gray-300'}
            ${isOpen ? 'ring-2 ring-blue-500 border-blue-500' : ''}
          `}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
              ) : (
                <BookOpen className="h-5 w-5 text-gray-400" />
              )}
              <div className="flex-1 min-w-0">
                {selectedSubject ? (
                  <div>
                    <div className="font-medium text-gray-900">{selectedSubject.name}</div>
                    <div className="text-sm text-gray-500">{selectedSubject.code}</div>
                  </div>
                ) : (
                  <span className="text-gray-500">{placeholder}</span>
                )}
              </div>
            </div>
            <ChevronDown 
              className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`} 
            />
          </div>
        </button>

        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden">
            <div className="p-3 border-b border-gray-200">
              <input
                type="text"
                placeholder="Search subjects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autoFocus
              />
            </div>
            
            <div className="max-h-48 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                  <span className="ml-2 text-gray-500">Loading subjects...</span>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center py-8 text-amber-600">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  <span className="text-sm">{error}</span>
                </div>
              ) : filteredSubjects.length === 0 ? (
                <div className="flex items-center justify-center py-8 text-gray-500">
                  <AlertCircle className="h-5 w-5 mr-2" />
                  <span className="text-sm">
                    {searchTerm ? 'No subjects found matching your search.' : 'No subjects available.'}
                  </span>
                </div>
              ) : (
                filteredSubjects.map((subject) => (
                  <button
                    key={subject._id}
                    type="button"
                    onClick={() => handleSubjectClick(subject)}
                    className={`
                      w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-150
                      ${selectedSubject?._id === subject._id ? 'bg-blue-50 border-l-4 border-blue-500' : ''}
                    `}
                  >
                    <div className="flex items-center space-x-3">
                      <BookOpen className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900">{subject.name}</div>
                        <div className="text-sm text-gray-500">{subject.code}</div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`
                          inline-flex items-center px-2 py-1 rounded-full text-xs font-medium
                          ${subject.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                          }
                        `}>
                          {subject.status}
                        </span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {showError && (
        <div className="flex items-center mt-2 text-red-600">
          <AlertCircle className="h-4 w-4 mr-1" />
          <span className="text-sm">Please select a subject</span>
        </div>
      )}
    </div>
  );
};
