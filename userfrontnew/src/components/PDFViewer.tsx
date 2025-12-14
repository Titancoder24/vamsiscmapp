import { Download, Eye, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface PDFViewerProps {
  pdfUrl: string;
  filename: string;
  isOpen: boolean;
  onClose: () => void;
}

const PDFViewer: React.FC<PDFViewerProps> = ({
  pdfUrl,
  filename,
  isOpen,
  onClose,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && pdfUrl) {
      setIsLoading(true);
      setError(null);
      
      // Auto-hide loading after 2 seconds since iframe load events are unreliable for PDFs
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen, pdfUrl]);

  const handleLoad = () => {
    // Hide loading immediately if iframe loads successfully
    setIsLoading(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setError('Failed to load PDF document. Please try downloading it instead.');
  };

  const handleDownload = () => {
    // Use download attribute with the presigned URL
    // This will trigger browser download without CORS issues
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = filename;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    
    // Append to body (required for Firefox)
    document.body.appendChild(link);
    link.click();
    
    // Clean up
    setTimeout(() => {
      document.body.removeChild(link);
    }, 100);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black bg-opacity-90 flex items-center justify-center p-4">
      <div className="relative w-full h-full max-w-6xl max-h-[90vh] bg-gray-900 rounded-lg shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-700">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold text-white">
              PDF Viewer
            </h2>
            <div className="text-gray-300 text-sm">
              {filename}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium transition-colors flex items-center gap-1"
              title="Download PDF"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* PDF Display Area */}
        <div className="flex-1 flex items-center justify-center p-4 overflow-hidden relative">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-75 z-10">
              <div className="text-white text-lg flex items-center gap-2">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                Loading PDF...
              </div>
            </div>
          )}
          {error ? (
            <div className="text-red-400 text-lg flex flex-col items-center gap-4">
              <Eye className="w-12 h-12" />
              <p>{error}</p>
              <button
                onClick={handleDownload}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download PDF Instead
              </button>
            </div>
          ) : (
            <iframe
              src={`${pdfUrl}#view=FitH`}
              className="w-full h-full border-0 rounded-md"
              title={`PDF Viewer - ${filename}`}
              onLoad={handleLoad}
              onError={handleError}
            />
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-between items-center">
          <div className="text-gray-300 text-sm flex items-center gap-2">
            <Eye className="w-4 h-4 text-purple-400" />
            <span>PDF Document Viewer</span>
          </div>
          <div className="text-gray-400 text-sm">
            Use browser zoom controls to adjust size
          </div>
        </div>
      </div>
    </div>
  );
};

export default PDFViewer;
