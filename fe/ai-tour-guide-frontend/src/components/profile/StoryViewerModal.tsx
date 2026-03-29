// src/components/profile/StoryViewerModal.tsx
import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface StoryItem {
  id: string;
  src: string;
  type: 'image' | 'video';
}

interface HighlightData {
  id: string;
  title: string;
  items: StoryItem[];
}

interface StoryViewerModalProps {
  highlight: HighlightData | null;
  onClose: () => void;
}

const StoryViewerModal: React.FC<StoryViewerModalProps> = ({ highlight, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Reset index khi mở highlight mới
  useEffect(() => {
    if (highlight) {
      setCurrentIndex(0);
      // Khóa scroll body
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [highlight]);

  if (!highlight) return null;

  const stories = highlight.items || [];
  const currentStory = stories[currentIndex];

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onClose(); // Hết story thì đóng
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center animate-fadeIn">
      
      {/* Header (Nút đóng & Tiêu đề) */}
      <div className="absolute top-4 left-0 right-0 flex justify-between items-center px-4 z-20 text-white">
        <h3 className="font-bold text-lg drop-shadow-md">{highlight.title}</h3>
        <button onClick={onClose} className="p-2 bg-black/20 rounded-full backdrop-blur-sm hover:bg-white/20 transition-colors">
          <X size={24} />
        </button>
      </div>

      {/* Navigation Buttons */}
      {currentIndex > 0 && (
        <button onClick={handlePrev} className="absolute left-4 z-20 p-2 bg-white/10 rounded-full text-white hover:bg-white/30 transition-all">
          <ChevronLeft size={32} />
        </button>
      )}
      <button onClick={handleNext} className="absolute right-4 z-20 p-2 bg-white/10 rounded-full text-white hover:bg-white/30 transition-all">
        <ChevronRight size={32} />
      </button>

      {/* MAIN CONTENT */}
      <div className="w-full h-full md:max-w-[500px] md:h-[90vh] bg-gray-900 relative flex items-center justify-center rounded-lg overflow-hidden">
        {stories.length === 0 ? (
          <div className="text-white/70">Chưa có tin nào.</div>
        ) : currentStory.type === 'video' ? (
          <video 
            src={currentStory.src} 
            className="w-full h-full object-contain" 
            autoPlay controls playsInline 
            onEnded={handleNext} // Tự chuyển khi hết video
          />
        ) : (
          <img 
            src={currentStory.src} 
            alt="story" 
            className="w-full h-full object-contain animate-fadeIn" 
            // Với ảnh, tạm thời click để chuyển (sau này làm timer 5s sau)
            onClick={handleNext}
          />
        )}
      </div>
    </div>
  );
};

export default StoryViewerModal;