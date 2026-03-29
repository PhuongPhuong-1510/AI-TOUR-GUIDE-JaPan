// components/common/CustomToast.tsx
import React, { useEffect, useState } from 'react';
import { Check, X, AlertCircle, Loader2 } from 'lucide-react'; // Thêm Loader2

interface CustomToastProps {
  message: string;
  // Thêm type 'loading' vào đây
  type: 'success' | 'error' | 'loading' | null; 
  onClose: () => void;
}

const CustomToast: React.FC<CustomToastProps> = ({ message, type, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (message) {
      setIsVisible(true);

      // LOGIC QUAN TRỌNG:
      // Nếu là 'loading' -> KHÔNG tự tắt (đợi tiến trình xong mới chuyển sang success/error)
      // Nếu là 'success'/'error' -> Tự tắt sau 3s
      if (type !== 'loading') {
        const timer = setTimeout(() => {
          handleClose();
        }, 3000);
        return () => clearTimeout(timer);
      }
    }
  }, [message, type]); // Thêm type vào dependency

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onClose();
    }, 400);
  };

  if (!message || !type) return null;

  return (
    <div 
      className={`fixed top-8 right-8 z-[10001] transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) ${
        isVisible 
          ? 'translate-y-0 opacity-100 scale-100' 
          : '-translate-y-4 opacity-0 scale-95'
      }`}
    >
      <div className="
        relative flex items-center gap-4 pl-4 pr-6 py-4
        bg-white rounded-lg shadow-[0_8px_30px_rgba(0,0,0,0.08)]
        border border-gray-100 min-w-[300px] max-w-sm
      ">
        {/* VẠCH MÀU & ICON THEO TRẠNG THÁI */}
        
        {/* 1. SUCCESS */}
        {type === 'success' && (
          <>
            <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-teal-500" />
            <div className="flex items-center justify-center w-8 h-8 rounded-full shrink-0 bg-teal-50 text-teal-600">
              <Check size={16} strokeWidth={2.5} />
            </div>
          </>
        )}

        {/* 2. ERROR */}
        {type === 'error' && (
          <>
            <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-rose-500" />
            <div className="flex items-center justify-center w-8 h-8 rounded-full shrink-0 bg-rose-50 text-rose-600">
              <AlertCircle size={16} strokeWidth={2.5} />
            </div>
          </>
        )}

        {/* 3. LOADING (MỚI) */}
        {type === 'loading' && (
          <>
            <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-blue-500" />
            <div className="flex items-center justify-center w-8 h-8 rounded-full shrink-0 bg-blue-50 text-blue-600">
              {/* Icon xoay */}
              <Loader2 size={18} strokeWidth={2.5} className="animate-spin" />
            </div>
          </>
        )}

        {/* NỘI DUNG */}
        <div className="flex-1">
          <h4 className="text-[13px] font-bold text-gray-900 leading-none mb-1 uppercase tracking-wide opacity-90">
            {type === 'success' ? 'Thành công' : type === 'error' ? 'Lỗi' : 'Đang xử lý'}
          </h4>
          <p className="text-[14px] font-medium text-gray-500 leading-snug">
            {message}
          </p>
        </div>

        {/* NÚT ĐÓNG (Chỉ hiện khi không loading) */}
        {type !== 'loading' && (
          <button onClick={handleClose} className="text-gray-300 hover:text-gray-600 transition-colors p-1">
            <X size={18} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
};

export default CustomToast;