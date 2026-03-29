// src/components/profile/SettingsPrivacyModal.tsx
import React, { useState, useEffect } from 'react';
import { 
  X, Save, Loader2, Shield, Lock, Mail, EyeOff, AlertTriangle, Trash2, Settings 
} from 'lucide-react';
import { 
  getAuth, updatePassword, updateEmail, EmailAuthProvider, 
  reauthenticateWithCredential, deleteUser 
} from 'firebase/auth';
import { updateUserProfile } from '../../services/userService';
import type { UserProfileData } from '../../services/userService';

interface SettingsPrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  userData: UserProfileData;
  currentUser: any;
}

const SettingsPrivacyModal: React.FC<SettingsPrivacyModalProps> = ({ isOpen, onClose, userData, currentUser }) => {
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isProfilePrivate, setIsProfilePrivate] = useState(false);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // --- KHÓA SCROLL BODY ĐỂ MODAL KHÔNG BỊ TRÔI ---
  useEffect(() => {
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      
      // Load dữ liệu hiện tại
      setEmail(currentUser?.email || '');
      setIsProfilePrivate(userData?.isProfilePrivate || false);
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
      
      // Reset form
      setCurrentPassword('');
      setNewPassword('');
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen, currentUser, userData]);

  const auth = getAuth();

  // Hàm xác thực lại người dùng
  const reauthenticate = async () => {
    if (!currentUser?.email) throw new Error("Không tìm thấy email người dùng");
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(currentUser, credential);
  };

  // --- HÀM LƯU CÀI ĐẶT ---
  const handleSave = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsSaving(true);

    try {
      if (isProfilePrivate !== userData.isProfilePrivate) {
        await updateUserProfile(currentUser.uid, { isProfilePrivate });
      }

      const isEmailChanged = email !== currentUser.email;
      const isPasswordChanged = newPassword.trim().length > 0;

      if (isEmailChanged || isPasswordChanged) {
        if (!currentPassword) {
          throw new Error("Vui lòng nhập Mật khẩu hiện tại để thay đổi Email hoặc Mật khẩu.");
        }

        await reauthenticate();

        if (isEmailChanged) {
          await updateEmail(currentUser, email);
        }
        if (isPasswordChanged) {
          if (newPassword.length < 6) throw new Error("Mật khẩu mới phải có ít nhất 6 ký tự.");
          await updatePassword(currentUser, newPassword);
        }
      }

      setSuccessMsg("Đã lưu cài đặt thành công!");
      setCurrentPassword('');
      setNewPassword('');
      
      setTimeout(() => onClose(), 1500);

    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        setErrorMsg("Mật khẩu hiện tại không chính xác.");
      } else if (error.code === 'auth/email-already-in-use') {
        setErrorMsg("Email này đã được sử dụng bởi tài khoản khác.");
      } else {
        setErrorMsg(error.message || "Có lỗi xảy ra, vui lòng thử lại.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  // --- HÀM XÓA TÀI KHOẢN ---
  const handleDeleteAccount = async () => {
    if (!window.confirm("CẢNH BÁO TỐI CAO: Hành động này không thể hoàn tác. Toàn bộ dữ liệu của bạn sẽ bị xóa. Bạn chắc chắn chứ?")) return;
    
    if (!currentPassword) {
      setErrorMsg("Vui lòng nhập Mật khẩu hiện tại vào ô trống bên trên để xác nhận xóa tài khoản.");
      return;
    }

    setIsDeleting(true);
    setErrorMsg('');
    try {
      await reauthenticate();
      await deleteUser(currentUser);
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        setErrorMsg("Mật khẩu hiện tại không chính xác.");
      } else {
        setErrorMsg("Không thể xóa tài khoản lúc này. Vui lòng thử lại sau.");
      }
      setIsDeleting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
      {/* Nền mờ kính (Glassmorphism backdrop) */}
      <div 
className="absolute inset-0 bg-black/50 transition-opacity duration-300"        onClick={onClose}
      ></div>

      {/* Modal chính */}
      <div className="relative w-full max-w-lg bg-white/80 backdrop-blur-2xl border border-white/60 shadow-[0_20px_60px_-15px_rgba(255,158,170,0.3)] rounded-[32px] overflow-hidden flex flex-col max-h-[90vh] animate-fadeInScale">
        
        {/* HEADER - Mềm mại và tinh tế hơn */}
        <div className="flex justify-between items-center p-6 border-b border-white/50 bg-white/40 sticky top-0 z-10">
            <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-tr from-pink-100 to-white rounded-2xl shadow-sm border border-white">
                    <Settings size={20} className="text-[#FF9EAA]" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-gray-800 tracking-tight">Cài đặt</h2>
                    <p className="text-xs text-gray-500 font-medium">Bảo mật & Quyền riêng tư</p>
                </div>
            </div>
            <button 
                onClick={onClose} 
                className="p-2.5 bg-white/60 hover:bg-white text-gray-400 hover:text-gray-600 rounded-full transition-all shadow-sm border border-gray-100"
            >
                <X size={20} strokeWidth={2.5} />
            </button>
        </div>

        {/* NỘI DUNG CHÍNH */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-8">
          
          {/* Thông báo */}
          {errorMsg && (
            <div className="p-4 bg-red-50/80 backdrop-blur-sm text-red-600 rounded-2xl text-sm border border-red-100 flex items-start gap-3 animate-fadeIn">
              <AlertTriangle size={18} className="shrink-0 mt-0.5 text-red-500"/> 
              <span className="font-medium leading-relaxed">{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-4 bg-green-50/80 backdrop-blur-sm text-green-600 rounded-2xl text-sm border border-green-100 flex items-center gap-3 animate-fadeIn">
              <Shield size={18} className="text-green-500" /> 
              <span className="font-medium">{successMsg}</span>
            </div>
          )}

          {/* QUYỀN RIÊNG TƯ */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest pl-2">Hiển thị</h3>
            <div className="p-1 bg-white/60 rounded-3xl border border-white shadow-sm">
                <div className="flex items-center justify-between p-4 bg-gray-50/50 rounded-[24px] transition-colors hover:bg-gray-50">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-2xl text-gray-400 shadow-sm border border-gray-100">
                    <EyeOff size={20} />
                    </div>
                    <div>
                    <p className="font-bold text-gray-800 text-sm">Tài khoản riêng tư</p>
                    <p className="text-xs text-gray-500 mt-0.5">Chỉ bạn bè mới thấy bài đăng của bạn</p>
                    </div>
                </div>
                {/* Nút bật/tắt (Toggle) được bo cong mềm mại hơn */}
                <label className="relative inline-flex items-center cursor-pointer mr-2">
                    <input type="checkbox" className="sr-only peer" checked={isProfilePrivate} onChange={() => setIsProfilePrivate(!isProfilePrivate)} />
                    <div className="w-12 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-[#FF9EAA] peer-checked:to-[#FF8FAB] shadow-inner"></div>
                </label>
                </div>
            </div>
          </div>

          {/* BẢO MẬT & ĐĂNG NHẬP */}
          <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest pl-2">Bảo mật</h3>
            
            <div className="p-5 bg-white/60 rounded-[28px] border border-white shadow-sm space-y-5">
                {/* Email */}
                <div className="group">
                    <label className="block text-[13px] font-bold text-gray-600 mb-2 pl-1">Email đăng nhập</label>
                    <div className="relative flex items-center">
                        <div className="absolute left-4 text-gray-400 group-focus-within:text-[#FF9EAA] transition-colors z-10">
                            <Mail size={18} strokeWidth={2.5} />
                        </div>
                        <input 
                            type="email" 
                            value={email} 
                            onChange={(e) => setEmail(e.target.value)} 
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50/50 border border-gray-200 rounded-2xl focus:bg-white focus:border-[#FF9EAA] focus:ring-[3px] focus:ring-pink-100/50 outline-none transition-all font-medium text-gray-800 text-sm" 
                            placeholder="Email của bạn" 
                        />
                    </div>
                </div>

                {/* Mật khẩu mới */}
                <div className="group">
                    <label className="block text-[13px] font-bold text-gray-600 mb-2 pl-1">Mật khẩu mới</label>
                    <div className="relative flex items-center">
                        <div className="absolute left-4 text-gray-400 group-focus-within:text-[#FF9EAA] transition-colors z-10">
                            <Lock size={18} strokeWidth={2.5} />
                        </div>
                        <input 
                            type="password" 
                            value={newPassword} 
                            onChange={(e) => setNewPassword(e.target.value)} 
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50/50 border border-gray-200 rounded-2xl focus:bg-white focus:border-[#FF9EAA] focus:ring-[3px] focus:ring-pink-100/50 outline-none transition-all font-medium text-gray-800 text-sm" 
                            placeholder="Bỏ trống nếu không đổi" 
                        />
                    </div>
                </div>

                {/* Mật khẩu hiện tại (Xác thực) */}
                <div className="group pt-3 border-t border-gray-100">
                    <label className="flex items-center gap-1.5 text-[13px] font-bold text-amber-500 mb-2 pl-1">
                        <Shield size={14} strokeWidth={3}/> Xác thực thay đổi
                    </label>
                    <div className="relative flex items-center">
                        <div className="absolute left-4 text-amber-300 group-focus-within:text-amber-500 transition-colors z-10">
                            <Lock size={18} strokeWidth={2.5} />
                        </div>
                        <input 
                            type="password" 
                            value={currentPassword} 
                            onChange={(e) => setCurrentPassword(e.target.value)} 
                            className="w-full pl-12 pr-4 py-3.5 bg-amber-50/30 border border-amber-100 rounded-2xl focus:bg-white focus:border-amber-400 focus:ring-[3px] focus:ring-amber-100/50 outline-none transition-all font-medium text-gray-800 text-sm placeholder-amber-200/80" 
                            placeholder="Nhập mật khẩu hiện tại..." 
                        />
                    </div>
                </div>
            </div>
          </div>

          {/* VÙNG NGUY HIỂM */}
          <div className="pt-4">
             <div className="p-5 bg-red-50/50 border border-red-100 rounded-[28px] flex items-center justify-between group hover:bg-red-50 transition-colors">
                <div>
                  <h4 className="text-red-600 font-bold text-sm flex items-center gap-2">
                    Xóa tài khoản
                  </h4>
                  <p className="text-red-400/80 text-[11px] font-medium mt-1">Dữ liệu sẽ bị xóa vĩnh viễn.</p>
                </div>
                <button 
                  onClick={handleDeleteAccount} 
                  disabled={isDeleting} 
                  className="px-5 py-2.5 bg-white text-red-500 border border-red-100 hover:bg-red-500 hover:text-white rounded-xl text-sm font-bold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} strokeWidth={2.5} />} 
                  Xóa
                </button>
             </div>
          </div>

        </div>

        {/* FOOTER */}
        <div className="p-5 border-t border-white/50 bg-white/40 flex justify-end gap-3 sticky bottom-0 z-10 backdrop-blur-md">
          <button 
            onClick={onClose} 
            className="px-6 py-2.5 rounded-xl text-gray-500 font-bold hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-100 transition-all text-sm"
          >
            Hủy
          </button>
          <button 
            onClick={handleSave} 
            disabled={isSaving} 
            className="px-8 py-2.5 bg-gradient-to-r from-[#FF9EAA] to-[#FF8FAB] text-white rounded-xl font-bold shadow-[0_8px_20px_rgba(255,158,170,0.3)] hover:shadow-[0_8px_25px_rgba(255,158,170,0.4)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed text-sm"
          >
            {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} strokeWidth={2.5} />} 
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPrivacyModal;