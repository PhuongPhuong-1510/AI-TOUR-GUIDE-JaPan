import React, { useState } from 'react';
import { Eye, EyeOff, Check, Loader2, AlertCircle } from 'lucide-react'; // Thêm icon Loader và Alert
import LogoImg from '../assets/logo.png';
import FujiImg from '../assets/login.png';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase'; // Import auth
import { signInWithEmailAndPassword } from 'firebase/auth'; // Import hàm đăng nhập

// --- Global Styles & Animation ---
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;700&family=Quicksand:wght@400;500;600;700&display=swap');
    
    .font-jp { font-family: 'Noto Serif JP', serif; }
    .font-body { font-family: 'Quicksand', sans-serif; }
    
    @keyframes float-sakura {
      0% { transform: translateY(-10vh) translateX(0) rotate(0deg); opacity: 0; }
      10% { opacity: 0.8; }
      100% { transform: translateY(110vh) translateX(20px) rotate(360deg); opacity: 0; }
    }
    @keyframes gentle-bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-8px); }
    }
  `}</style>
);

// --- Sakura Background ---
const SakuraBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-[#FFF5F7]" />
    {[...Array(15)].map((_, i) => (
      <div
        key={i}
        className="absolute"
        style={{
          top: `${Math.random() * 100}%`,
          left: `${Math.random() * 100}%`,
          animation: `float-sakura ${15 + Math.random() * 10}s linear infinite`,
          animationDelay: `${Math.random() * 10}s`,
          width: `${10 + Math.random() * 20}px`
        }}
      >
        <svg viewBox="0 0 24 24" fill={Math.random() > 0.5 ? "#FFB7C5" : "#FFC0CB"} className="opacity-60">
          <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
        </svg>
      </div>
    ))}
  </div>
);

// --- Input Component ---
interface InputFieldProps {
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean; // [Mới]
}

const InputField: React.FC<InputFieldProps> = ({ label, type = "text", placeholder, value, onChange }) => {
  const [showPass, setShowPass] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputType = type === 'password' ? (showPass ? 'text' : 'password') : type;

  return (

    <div className="mb-4 group">
      <label className="block text-sm font-bold mb-1.5 text-gray-600 ml-1">
        {label}
      </label>
      <div className={`relative flex items-center bg-white rounded-xl border transition-all duration-300 ${isFocused ? 'border-[#FF9EAA] shadow-[0_0_0_4px_rgba(255,158,170,0.1)]' : 'border-gray-200 shadow-sm'}`}>
        <input
          type={inputType}
          value={value}
          onChange={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="w-full px-4 py-3 bg-transparent rounded-xl focus:outline-none text-gray-700 placeholder-gray-400 font-medium font-body text-base"
        />
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShowPass(!showPass)}
            className="absolute right-4 text-gray-400 hover:text-[#FF9EAA] transition-colors"
          >
            {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
};

export default function LoginApp() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: '', password: '', rememberMe: false });
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Reset lỗi cũ
    setError('');
    
    // Validation cơ bản
    if (!formData.email || !formData.password) {
      setError("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }

    setLoading(true);

    try {
      // 1. Gọi hàm đăng nhập của Firebase
      await signInWithEmailAndPassword(auth, formData.email, formData.password);
      
      // 2. Nếu thành công -> App.tsx (AuthContext) sẽ tự phát hiện
      // Chúng ta chỉ cần chuyển hướng
      console.log("Đăng nhập thành công!");
      navigate('/');
      
    } catch (err: any) {
      console.error("Lỗi đăng nhập:", err.code);
      
      // 3. Xử lý hiển thị lỗi tiếng Việt
      let msg = "Đăng nhập thất bại. Vui lòng thử lại.";
      switch (err.code) {
        case 'auth/invalid-email':
          msg = "Email không hợp lệ.";
          break;
        case 'auth/user-not-found':
          msg = "Tài khoản không tồn tại.";
          break;
        case 'auth/wrong-password':
          msg = "Sai mật khẩu.";
          break;
        case 'auth/invalid-credential':
          msg = "Email hoặc mật khẩu không đúng.";
          break;
        case 'auth/too-many-requests':
          msg = "Quá nhiều lần thử sai. Vui lòng thử lại sau.";
          break;
      }
      setError(msg);
    } finally {
      // Luôn tắt loading dù thành công hay thất bại
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col font-body bg-white/10">
      <GlobalStyles />

      {/* LOGO GÓC TRÁI MÀN HÌNH */}
      <div
        className="fixed top-4 left-4 flex items-center gap-3 cursor-pointer z-30"
      >
        <img src={LogoImg} alt="Logo" className="h-10 w-10 object-contain" />
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-semibold text-gray-900">AI</span>
          <span className="text-lg font-medium text-gray-900">ツアーガイド JP</span>
        </div>
      </div>

      {/* 1. ẢNH HEADER (Chiều cao giảm xuống ~35vh) */}
      <div className="relative w-full h-[40vh] lg:h-[45vh] flex-shrink-0 z-10">
        <div className="absolute inset-0 bg-black/10 z-10" />
        <img
          src={FujiImg}
          alt="Mount Fuji"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/10 to-transparent z-10 rounded-b-[40px] translate-y-[1px]" />
      </div>

      <SakuraBackground />




      {/* 2. FORM CONTAINER (Đè lên ảnh với margin âm) */}
      <div className="flex-1 flex flex-col items-center justify-start z-20 px-4 pb-12 -mt-24">

        {/* Container chính giới hạn chiều rộng */}
        <div className="w-full max-w-[520px] relative">

          {/*Mascot (Lấp ló) */}
        

          {/* Card Form */}
          <div className="bg-white/40 backdrop-blur-xl border border-white/60 shadow-xl rounded-[32px] p-10 lg:p-12 w-full">

            {/* Header */}
            <div className="text-center mb-6">
              <h1 className="font-jp text-2xl font-bold text-gray-800">Chào mừng trở lại!</h1>
              <p className="text-gray-500 text-sm mt-1">Vui lòng nhập thông tin đăng nhập</p>
            </div>
            {/* Thông báo lỗi (Hiển thị nếu có) */}
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-200 rounded-xl flex items-center gap-2 text-red-600 text-sm animate-pulse">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin}>
              <InputField
                label="Email"
                type="email"
                placeholder="name@example.com"
                value={formData.email}
                disabled={loading} // Khóa khi loading
                onChange={(e) => {
                   setFormData({ ...formData, email: e.target.value });
                   if (error) setError(''); // Xóa lỗi khi người dùng gõ lại
                }}
              />

              <InputField
                label="Mật khẩu"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                disabled={loading} // Khóa khi loading
                onChange={(e) => {
                   setFormData({ ...formData, password: e.target.value });
                   if (error) setError('');
                }}
              />

              {/* Remember Me & Forgot Password Row */}
              <div className="flex items-center justify-between mb-6 mt-2">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={formData.rememberMe}
                      onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                    />
                    <div className="w-5 h-5 border-2 border-gray-300 rounded-md peer-checked:bg-[#FF9EAA] peer-checked:border-[#FF9EAA] transition-all"></div>
                    <Check size={12} className="absolute top-1 left-1 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" />
                  </div>
                  <span className="text-sm text-gray-500 group-hover:text-gray-700 transition-colors">Ghi nhớ tôi</span>
                </label>

                <a href="#" className="text-sm font-bold text-[#FF9EAA] hover:text-[#ff8fab] transition-colors">
                  Quên mật khẩu?
                </a>
              </div>

              {/* Nút Đăng nhập có Loading */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3.5 rounded-xl text-white font-bold text-lg shadow-lg shadow-pink-200/80 transition-all flex items-center justify-center gap-2
                  ${loading 
                    ? 'bg-pink-300 cursor-not-allowed' 
                    : 'bg-[#FF9EAA] hover:bg-[#ff8fab] active:scale-[0.98]'
                  }
                `}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    <span>Đang xử lý...</span>
                  </>
                ) : (
                  "Đăng nhập"
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex py-6 items-center">
              <div className="flex-grow border-t border-gray-200"></div>
              <span className="flex-shrink mx-4 text-gray-400 text-xs uppercase font-bold tracking-wider">Hoặc tiếp tục với</span>
              <div className="flex-grow border-t border-gray-200"></div>
            </div>

             {/* Social Login (Chỉ để UI, chưa logic) */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <button type="button" className="flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-colors shadow-sm active:scale-[0.98]">
                <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26.81-.58z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                <span className="text-sm font-bold text-gray-600">Google</span>
              </button>

              <button type="button" className="flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-200 bg-white hover:bg-blue-50 hover:border-blue-100 transition-colors shadow-sm active:scale-[0.98] group">
                <svg className="w-5 h-5 text-[#1877F2]" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.791-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                <span className="text-sm font-bold text-gray-600 group-hover:text-[#1877F2]">Facebook</span>
              </button>
            </div>

            <div className="text-center">
              <p className="text-gray-500 text-sm">
                Chưa có tài khoản? 
                <span 
                  onClick={() => navigate("/register")} 
                  className="font-bold text-[#FF9EAA] hover:underline ml-1 cursor-pointer"
                >
                  Đăng ký ngay
                </span>
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}