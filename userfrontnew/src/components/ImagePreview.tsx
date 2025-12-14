import { ChevronLeft, ChevronRight, Eye, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface PageImage {
  pageNumber: number;
  imageUrl: string;
  language: string;
  questionsFound: number;
}

interface ImagePreviewProps {
  pageImages: PageImage[];
  isOpen: boolean;
  onClose: () => void;
  currentPage?: number;
  onPageChange?: (page: number) => void;
}

const ImagePreview: React.FC<ImagePreviewProps> = ({
  pageImages,
  isOpen,
  onClose,
  currentPage = 1,
  onPageChange
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Update current image index when currentPage changes
  useEffect(() => {
    if (currentPage && pageImages.length > 0) {
      const index = pageImages.findIndex(img => img.pageNumber === currentPage);
      if (index !== -1) {
        setCurrentImageIndex(index);
      }
    }
  }, [currentPage, pageImages]);

  const handlePrevious = () => {
    if (currentImageIndex > 0) {
      const newIndex = currentImageIndex - 1;
      setCurrentImageIndex(newIndex);
      onPageChange?.(pageImages[newIndex].pageNumber);
    }
  };

  const handleNext = () => {
    if (currentImageIndex < pageImages.length - 1) {
      const newIndex = currentImageIndex + 1;
      setCurrentImageIndex(newIndex);
      onPageChange?.(pageImages[newIndex].pageNumber);
    }
  };

  const handleImageLoad = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
    console.error('Failed to load image:', pageImages[currentImageIndex]?.imageUrl);
  };

  if (!isOpen || pageImages.length === 0) {
    return null;
  }

  const currentImage = pageImages[currentImageIndex];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-6xl max-h-[90vh] w-full mx-4 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-gray-800">
              PDF Page Preview
            </h3>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Eye className="w-4 h-4" />
              <span>
                Page {currentImage?.pageNumber} of {pageImages.length}
              </span>
              {currentImage?.questionsFound > 0 && (
                <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                  {currentImage.questionsFound} questions found
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Image Container */}
        <div className="flex-1 flex items-center justify-center p-4 relative">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
          )}
          
          <img
            src={currentImage?.imageUrl}
            alt={`Page ${currentImage?.pageNumber}`}
            className="max-w-full max-h-full object-contain shadow-lg"
            onLoad={handleImageLoad}
            onError={handleImageError}
            onLoadStart={() => setIsLoading(true)}
          />
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between p-4 border-t">
          <button
            onClick={handlePrevious}
            disabled={currentImageIndex === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              currentImageIndex === 0
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-purple-600 text-white hover:bg-purple-700'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          {/* Page Indicators */}
          <div className="flex items-center gap-2">
            {pageImages.map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  setCurrentImageIndex(index);
                  onPageChange?.(pageImages[index].pageNumber);
                }}
                className={`w-8 h-8 rounded-full text-sm font-medium transition-colors ${
                  index === currentImageIndex
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          <button
            onClick={handleNext}
            disabled={currentImageIndex === pageImages.length - 1}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              currentImageIndex === pageImages.length - 1
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-purple-600 text-white hover:bg-purple-700'
            }`}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Page Info */}
        <div className="px-4 pb-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Language: {currentImage?.language}</span>
              <span>Questions Found: {currentImage?.questionsFound || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImagePreview;
