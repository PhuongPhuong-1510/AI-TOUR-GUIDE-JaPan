import React from 'react';
import { Settings } from 'lucide-react';

interface NavbarProps {
  onSettingsClick?: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ onSettingsClick }) => (
  <nav className="flex items-center justify-between mb-6 border-b border-gray-200/50 pb-4">
    <div className="flex items-center gap-2 cursor-pointer group">
      <div className="text-[#FF9EAA]">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
        </svg>
      </div>
      <span className="text-gray-700 font-bold text-xl hidden sm:block">Trang cá nhân</span>
    </div>
    
    <div className="flex items-center gap-4">
      {/* 🌟 CHỈ CẦN THÊM ĐIỀU KIỆN {onSettingsClick && (...)} VÀO ĐÂY */}
      {onSettingsClick && (
        <button 
          onClick={onSettingsClick} 
          className="p-2 bg-white/50 rounded-full text-gray-500 hover:text-[#FF9EAA] shadow-sm transition-colors"
        >
          <Settings size={22} />
        </button>
      )}
    </div>
  </nav>
);

export default Navbar;