import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';

interface InputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
  title: string;
  placeholder?: string;
  isLoading?: boolean;
}

const InputModal: React.FC<InputModalProps> = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  title, 
  placeholder = "Nhập nội dung...", 
  isLoading = false 
}) => {
  const [value, setValue] = useState('');

  // Reset value mỗi khi mở modal
  useEffect(() => {
    if (isOpen) setValue('');
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
      {/* OVERLAY - Nền tối mờ */}
      <div 
        className="absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity" 
        onClick={!isLoading ? onClose : undefined}
      ></div>

      {/* MODAL CONTENT */}
      <div className="
        relative w-full max-w-md bg-white rounded-2xl shadow-2xl 
        border border-white/50 animate-fadeInScale overflow-hidden
      ">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-gray-800">{title}</h3>
          <button 
            onClick={onClose} 
            disabled={isLoading}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <input
            autoFocus
            type="text"
            className="w-full px-4 py-3 text-gray-700 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF9EAA]/50 focus:border-[#FF9EAA] transition-all"
            placeholder={placeholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && value.trim() && !isLoading) {
                onSubmit(value);
              }
            }}
            disabled={isLoading}
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700 hover:bg-gray-200/50 rounded-lg transition-colors disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            onClick={() => onSubmit(value)}
            disabled={!value.trim() || isLoading}
            className="
              px-6 py-2 text-sm font-bold text-white bg-[#FF9EAA] rounded-lg 
              shadow-[0_4px_14px_0_rgba(255,158,170,0.39)] 
              hover:bg-[#ff8fab] hover:shadow-[0_6px_20px_rgba(255,158,170,0.23)] 
              disabled:opacity-50 disabled:shadow-none transition-all
              flex items-center gap-2
            "
          >
            {isLoading && <Loader2 size={16} className="animate-spin" />}
            {isLoading ? 'Đang xử lý...' : 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InputModal;