import React, { useState, useEffect } from 'react';
import {
  MapPin, Link as LinkIcon, Edit3, Settings,
  Sparkles, User, X, Save, Loader2, Camera,
} from 'lucide-react';
import { updateUserProfile } from '..//../services/userService';
import type { UserProfileData as UserProfileDataType } from '..//../services/userService';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userData: UserProfileDataType;
  userId: string;
}

const EditProfileModal: React.FC<EditProfileModalProps> = ({ isOpen, onClose, userData, userId }) => {
  const [formData, setFormData] = useState<UserProfileDataType>(userData);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) setFormData(userData);
  }, [isOpen, userData]);

  // --- KHÓA SCROLL BODY ĐỂ MODAL KHÔNG BỊ TRÔI ---
  useEffect(() => {
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    };
  }, [isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateUserProfile(userId, {
        fullName: formData.fullName,
        bio: formData.bio,
        city: formData.city,
        website: formData.website,
        username: formData.username
      });
      setIsSaving(false);
      onClose();
    } catch (error) {
      setIsSaving(false);
      alert("Có lỗi xảy ra, vui lòng thử lại!");
    }
  };

  if (!isOpen) return null;

  return (
    // SỬA: fixed inset-0 z-[9999] h-screen w-screen -> Luôn full màn hình
    <div className="fixed inset-0 z-[9999] h-screen w-screen flex items-center justify-center p-4 overflow-hidden">
      
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity duration-300" 
        onClick={onClose}
      ></div>

      {/* Modal Container */}
      {/* Sửa max-h-[90vh] và overflow-hidden để không bị tràn */}
      <div className="relative bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden animate-fadeIn scale-100 flex flex-col max-h-[85vh] z-10">

        {/* --- HEADER --- */}
        <div className="relative h-40 flex-shrink-0 bg-gray-100">
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={formData.coverPhotoURL || "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80"}
              alt="Background"
              // BỎ scale-110 ĐỂ ẢNH NÉT HƠN
              className="w-full h-full object-cover filter blur-[2px] opacity-90" 
            />
            <div className="absolute inset-0 bg-black/40"></div>
          </div>

          <div className="absolute top-4 right-4 z-10">
            <button
              onClick={onClose}
              className="p-2 bg-white/20 hover:bg-white/40 border border-white/30 rounded-full text-white transition-all backdrop-blur-md shadow-sm"
            >
              <X size={20} />
            </button>
          </div>

          <div className="absolute top-6 left-0 right-0 text-center z-10">
            <span className="text-white/90 font-medium text-sm tracking-widest uppercase flex items-center justify-center gap-2">
              <Sparkles size={14} className="text-[#FF9EAA]" /> Chỉnh sửa hồ sơ
            </span>
          </div>

          <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2 z-20">
            <div className="relative group">
              <div className="w-28 h-28 rounded-full border-[5px] border-white shadow-2xl overflow-hidden bg-white">
                <img src={formData.photoURL || "https://i.pravatar.cc/150"} alt="Avatar" className="w-full h-full object-cover" />
              </div>
              <div className="absolute bottom-1 right-1 bg-[#FF9EAA] p-2 rounded-full border-2 border-white text-white shadow-md">
                <Camera size={14} />
              </div>
            </div>
          </div>
        </div>

        {/* --- FORM CONTENT --- */}
        {/* Thêm overflow-y-auto để cuộn nội dung form nếu màn hình nhỏ */}
        <div className="pt-16 px-8 pb-6 space-y-5 overflow-y-auto custom-scrollbar flex-1 bg-white">
          <div className="text-center mb-4">
            <h3 className="font-bold text-xl text-gray-800">{formData.fullName || "Tên của bạn"}</h3>
            <p className="text-sm text-gray-400 font-medium">{formData.username || "@username"}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Tên hiển thị</label>
              <div className="relative">
                <div className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#FF9EAA] transition-colors"><User size={18} /></div>
                <input name="fullName" value={formData.fullName || ''} onChange={handleChange} className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:border-[#FF9EAA] focus:ring-4 focus:ring-pink-100 outline-none transition-all font-medium text-gray-700" placeholder="Tên của bạn" />
              </div>
            </div>
            <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Username</label>
              <div className="relative">
                <div className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#FF9EAA] transition-colors"><Settings size={18} /></div>
                <input name="username" value={formData.username || ''} onChange={handleChange} className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:border-[#FF9EAA] focus:ring-4 focus:ring-pink-100 outline-none transition-all font-medium text-gray-700" placeholder="@username" />
              </div>
            </div>
          </div>

          <div className="group">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Tiểu sử</label>
            <div className="relative">
              <div className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#FF9EAA] transition-colors"><Edit3 size={18} /></div>
              <textarea name="bio" value={formData.bio || ''} onChange={handleChange} rows={3} className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:border-[#FF9EAA] focus:ring-4 focus:ring-pink-100 outline-none transition-all resize-none text-gray-700 leading-relaxed" placeholder="Hãy viết vài dòng về bản thân bạn..." />
            </div>
          </div>

          <div className="space-y-4">
            <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Thành phố</label>
              <div className="relative">
                <div className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#FF9EAA] transition-colors"><MapPin size={18} /></div>
                <input name="city" value={formData.city || ''} onChange={handleChange} className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:border-[#FF9EAA] focus:ring-4 focus:ring-pink-100 outline-none transition-all text-gray-700" placeholder="Tokyo, Japan" />
              </div>
            </div>
            <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Website</label>
              <div className="relative">
                <div className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-[#FF9EAA] transition-colors"><LinkIcon size={18} /></div>
                <input name="website" value={formData.website || ''} onChange={handleChange} className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:border-[#FF9EAA] focus:ring-4 focus:ring-pink-100 outline-none transition-all text-gray-700" placeholder="https://your-site.com" />
              </div>
            </div>
          </div>
        </div>

        {/* --- FOOTER --- */}
        <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3 flex-shrink-0">
          <button onClick={onClose} className="px-6 py-3 rounded-xl text-gray-500 font-bold hover:bg-gray-100 transition-colors">Hủy bỏ</button>
          <button onClick={handleSave} disabled={isSaving} className="px-8 py-3 bg-gradient-to-r from-[#FF9EAA] to-[#FF8FAB] text-white rounded-xl font-bold shadow-lg shadow-pink-200 hover:shadow-pink-300 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
            {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditProfileModal;