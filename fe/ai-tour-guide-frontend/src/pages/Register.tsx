import React, { useState, useEffect } from 'react';
import { Camera, MapPin, Heart, ChevronLeft, ChevronRight, Check, Sparkles, Eye, EyeOff, Loader2 } from 'lucide-react';
import LogoImg from '../assets/logo.png';
import FujiImg from '../assets/login.png';
import { useNavigate } from 'react-router-dom';
import { User, Briefcase, Trash2, Calendar, Plane, Utensils, BookOpen, Laptop, Music } from 'lucide-react'; // Nhớ import thêm icon
import { auth, db, storage } from '../firebase';
import { createUserWithEmailAndPassword } from "firebase/auth";

// 3. Import các hàm Database (Firestore)
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

// 4. Import các hàm Kho lưu trữ (Storage - Upload ảnh)
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
// --- Interfaces định nghĩa kiểu dữ liệu ---
interface ButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  disabled?: boolean; // Thêm disabled cho lúc loading
}

interface InputFieldProps {
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  icon?: React.ReactNode;
  error?: string; // Thêm prop hiển thị lỗi
}

interface InterestItem {
  id: number;
  name: string;
  icon: React.ReactNode;
}

interface FormDataState {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string; // Mới: Thêm nhập lại mật khẩu
  dob: string;
  city: string;
  interests: string[];
  bio: string;
  avatar: string | null; // Chỉ để hiển thị preview
  avatarFile: File | null;
  gender: 'Nam' | 'Nữ' | 'Khác' | '';
  userType: 'Cá nhân' | 'Doanh nghiệp';
  language: 'vi' | 'ja';
}

// --- Components nhỏ tái sử dụng ---

// 1. Nút bấm chính (Đã thêm loading state style)
const PrimaryButton: React.FC<ButtonProps> = ({ children, onClick, className = '', disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    // Hiệu ứng Glassmorphism: bg-white/40, backdrop-blur-xl, viền trắng mờ
    className={`w-full py-3.5 px-6 rounded-2xl bg-white/40 backdrop-blur-xl border border-white/60 text-[#FF9EAA] font-bold text-lg 
      shadow-[0_8px_32px_0_rgba(255,158,170,0.2)] flex items-center justify-center gap-2 transition-all 
      ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/60 hover:shadow-[0_8px_32px_0_rgba(255,158,170,0.3)] transform active:scale-95'} 
      ${className}`}
  >
    {children}
  </button>
);

// 2. Nút phụ
const SecondaryButton: React.FC<ButtonProps> = ({ children, onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full py-3 px-6 rounded-2xl bg-white/20 backdrop-blur-md border border-white/40 text-gray-500 font-medium transition-all hover:bg-white/40 ${className}`}
  >
    {children}
  </button>
);

// 3. Input Field (Đã nâng cấp: Hiện lỗi & Toggle Password)
// 3. Input Field
const InputField: React.FC<InputFieldProps> = ({ label, type = "text", placeholder, value, onChange, icon, error }) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordType = type === "password";
  const inputType = isPasswordType ? (showPassword ? "text" : "password") : type;

  return (
    <div className="mb-4">
      <label className="block text-gray-500 text-sm font-medium mb-1.5 ml-1">{label}</label>
      <div className="relative group">
        <input
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          // Giữ nguyên các class của input, chỉ đảm bảo pr-12 (padding-right) đủ rộng để icon không đè lên chữ
          className={`w-full pl-4 pr-12 py-3.5 bg-white/80 border rounded-2xl focus:outline-none focus:ring-2 transition-all shadow-sm group-hover:shadow-md
            ${error ? 'border-red-400 focus:ring-red-200' : 'border-pink-100 focus:ring-[#FF9EAA] focus:bg-white'}
            text-gray-700 placeholder-gray-400`}
        />

        {/* --- SỬA Ở ĐÂY --- */}
        {/* Thay 'top-3.5' bằng 'top-1/2 -translate-y-1/2' */}
        <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 flex items-center justify-center">

          {isPasswordType ? (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              // Thêm flex để icon trong button cũng được căn giữa
              className="focus:outline-none hover:text-gray-600 flex items-center justify-center"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          ) : (
            // Nếu là icon thường (như icon Lịch ngày sinh)
            <span className="flex items-center justify-center pointer-events-none">                {icon}
            </span>
          )}

        </div>
      </div>
      {error && <p className="text-red-500 text-xs ml-1 mt-1">{error}</p>}
    </div>
  );
};

// 4. Background Hoa Anh Đào (Giữ nguyên)
const SakuraBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-gradient-to-b from-[#FFF0F5] via-[#FFF5F7] to-[#FFE4E1]">
    {[...Array(8)].map((_, i) => (
      <div
        key={i}
        className="absolute animate-float opacity-30"
        style={{
          top: `${Math.random() * 100}%`,
          left: `${Math.random() * 100}%`,
          animationDuration: `${10 + Math.random() * 20}s`,
          transform: `rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random()})`
        }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="#FFB7C5">
          <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
        </svg>
      </div>
    ))}
  </div>
);

export default function RegisterApp() {
  const [step, setStep] = useState<number>(1);
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false); // State loading

  // State dữ liệu form
  const [formData, setFormData] = useState<FormDataState>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '', // Khởi tạo trường mới
    dob: '',
    city: '',
    interests: [],
    bio: '',
    avatar: null,
    avatarFile: null, // [MỚI]
    gender: '',
    userType: 'Cá nhân',
    language: 'vi'
  });

  // State chứa lỗi validation
  const [errors, setErrors] = useState<Partial<Record<keyof FormDataState, string>>>({});

  const cities: string[] = ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Tokyo", "Osaka", "Kyoto"];

  const interestList: InterestItem[] = [
    { id: 1, name: "Du lịch", icon: <Plane size={24} /> },
    { id: 2, name: "Ẩm thực", icon: <Utensils size={24} /> },
    { id: 3, name: "Nhiếp ảnh", icon: <Camera size={24} /> },
    { id: 4, name: "Manga", icon: <BookOpen size={24} /> }, // Thay thế Torii
    { id: 5, name: "Công nghệ", icon: <Laptop size={24} /> },
    { id: 6, name: "Âm nhạc", icon: <Music size={24} /> },
  ];
  // --- Mới: Cleanup URL ảnh để tránh memory leak (Mục 5) ---
  useEffect(() => {
    return () => {
      if (formData.avatar) {
        URL.revokeObjectURL(formData.avatar);
      }
    };
  }, [formData.avatar]);

  // --- Mới: Hàm Validation cho Step 1 (Mục 1 & 2) ---
  const validateStep1 = () => {
    const newErrors: Partial<Record<keyof FormDataState, string>> = {};
    let isValid = true;

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Họ tên không được để trống";
      isValid = false;
    }

    // Regex email đơn giản
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.email = "Email không được để trống";
      isValid = false;
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Email không hợp lệ";
      isValid = false;
    }

    if (!formData.password) {
      newErrors.password = "Mật khẩu không được để trống";
      isValid = false;
    } else if (formData.password.length < 6) {
      newErrors.password = "Mật khẩu phải từ 6 ký tự trở lên";
      isValid = false;
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Mật khẩu nhập lại không khớp";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleNext = () => {
    if (step === 1) {
      if (validateStep1()) {
        setStep(prev => prev + 1);
      }
    } else {
      setStep(prev => prev + 1);
    }
  };

  const handleBack = () => setStep(prev => prev - 1);

  const toggleInterest = (interest: string) => {
    if (formData.interests.includes(interest)) {
      setFormData({ ...formData, interests: formData.interests.filter(i => i !== interest) });
    } else {
      setFormData({ ...formData, interests: [...formData.interests, interest] });
    }
  };

  // [NEW] Hàm xử lý Avatar nâng cao
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      // 1. Validate loại file (Chỉ ảnh)
      if (!file.type.startsWith('image/')) {
        alert("Vui lòng chỉ chọn file hình ảnh (JPG, PNG,...)");
        return;
      }

      // 2. Validate dung lượng (Ví dụ: < 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        alert("Dung lượng ảnh quá lớn! Vui lòng chọn ảnh dưới 5MB.");
        return;
      }

      // Revoke link cũ để tránh leak bộ nhớ
      if (formData.avatar) URL.revokeObjectURL(formData.avatar);

      setFormData({
        ...formData,
        avatar: URL.createObjectURL(file), // Link ảo để xem trước
        avatarFile: file // [MỚI] Lưu file thật vào đây
      });
    }
  };

  // [NEW] Hàm xóa Avatar
  const removeAvatar = (e: React.MouseEvent) => {
    e.stopPropagation(); // Ngăn sự kiện click lan ra ngoài (không mở hộp thoại upload)
    if (formData.avatar) URL.revokeObjectURL(formData.avatar);
    setFormData({ ...formData, avatar: null });
  };

  // --- Mới: Hàm Submit xử lý logic Đăng ký & Khởi tạo Data ---
  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      // 1. Tạo user Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;

      let photoURL = "";

      // 2. UPLOAD LÊN CLOUDINARY
      if (formData.avatarFile) {
        photoURL = await uploadToCloudinary(formData.avatarFile);
      } else {
        photoURL = "https://i.pravatar.cc/150"; // Ảnh mặc định nếu không upload
      }

      // 3. 🌟 KHỞI TẠO HỒ SƠ NGƯỜI DÙNG TRÊN FIRESTORE
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        fullName: formData.fullName,
        email: formData.email,
        dob: formData.dob,
        city: formData.city,
        interests: formData.interests,
        bio: formData.bio,
        gender: formData.gender,
        userType: formData.userType,
        photoURL: photoURL,
        language: formData.language || 'vi',
        
        // --- 🌟 PHẦN QUAN TRỌNG: TỰ ĐỘNG HÓA CÁC TRƯỜNG FOLLOW/STATS ---
        followerIds: [], // Khởi tạo mảng rỗng cho người theo dõi
        followingIds: [], // Khởi tạo mảng rỗng cho người mình đang theo dõi
        stats: {
          posts: 0,     // Tổng bài viết
          followers: 0, // Tổng số người theo dõi (đối ứng với followerIds)
          following: 0  // Tổng số người đang theo dõi (đối ứng với followingIds)
        },
        
        createdAt: serverTimestamp(),
      });

      // 4. Thành công
      setIsLoading(false);
      setStep(4); // Chuyển sang màn hình chúc mừng

    } catch (error: any) {
      setIsLoading(false);
      console.error("Lỗi đăng ký:", error);
      
      let msg = "Đăng ký thất bại. Vui lòng thử lại.";
      if (error.code === 'auth/email-already-in-use') msg = "Email này đã được sử dụng.";
      alert(msg);
    }
  };

  // --- Render Steps ---

  const renderStep1 = () => (
    <div className="animate-fadeIn">
      <div className="text-center mb-6">
        <h2 className="font-serif text-3xl text-gray-800 font-bold mb-2">Đăng ký</h2>
        <p className="text-gray-500">Tham gia cùng chúng tôi để khám phá</p>
      </div>

      <div className="space-y-1">
        <InputField
          label="Họ và tên"
          placeholder="Nguyễn Văn A"
          value={formData.fullName}
          onChange={(e) => {
            setFormData({ ...formData, fullName: e.target.value });
            if (errors.fullName) setErrors({ ...errors, fullName: '' }); // Xóa lỗi khi gõ
          }}
          error={errors.fullName}
        />
        <InputField
          label="Email"
          type="email"
          placeholder="name@example.com"
          value={formData.email}
          onChange={(e) => {
            setFormData({ ...formData, email: e.target.value });
            if (errors.email) setErrors({ ...errors, email: '' });
          }}
          error={errors.email}
        />
        <InputField
          label="Mật khẩu"
          type="password"
          placeholder="••••••••"
          value={formData.password}
          onChange={(e) => {
            setFormData({ ...formData, password: e.target.value });
            if (errors.password) setErrors({ ...errors, password: '' });
          }}
          error={errors.password}
        />
        {/* Mới: Trường nhập lại mật khẩu */}
        <InputField
          label="Nhập lại mật khẩu"
          type="password"
          placeholder="••••••••"
          value={formData.confirmPassword}
          onChange={(e) => {
            setFormData({ ...formData, confirmPassword: e.target.value });
            if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
          }}
          error={errors.confirmPassword}
        />
        <InputField
          label="Ngày sinh"
          type="date"
          value={formData.dob}
          onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
          icon={<Calendar size={20} />}
        />
      </div>

      {/* 🌟 CHỌN NGÔN NGỮ: ĐỒNG BỘ FONT & STYLE HỒNG KÍNH */}
    <div className="mt-5 mb-5">
      <label className="block text-gray-500 text-sm font-medium mb-2 ml-1">
        Ngôn ngữ hiển thị
      </label>
      
      <div className="flex gap-3 bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-pink-100/50 shadow-sm">
        {[
          { id: 'vi', label: 'Tiếng Việt', flag: 'https://flagcdn.com/w80/vn.png' },
          { id: 'ja', label: '日本語', flag: 'https://flagcdn.com/w80/jp.png' }
        ].map((lang) => {
          const isSelected = formData.language === lang.id;
          return (
            <button
              key={lang.id}
              type="button"
              onClick={() => setFormData({ ...formData, language: lang.id as any })}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all duration-500 relative ${
                isSelected 
                ? 'bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_20px_rgba(255,158,170,0.2)] scale-[1.01]' 
                : 'bg-transparent hover:bg-white/20'
              }`}
            >
              <img 
                src={lang.flag} 
                alt={lang.label} 
                className={`w-5 h-3.5 object-cover rounded-[2px] shadow-sm transition-all duration-500 ${isSelected ? 'brightness-110' : 'grayscale opacity-40'}`} 
              />
              
              {/* 🌟 ĐỒNG BỘ FONT: Dùng text-gray-700 và font-medium để khớp với InputField */}
              <span className={`text-[15px] font-medium transition-colors duration-500 ${isSelected ? 'text-[#FF9EAA]' : 'text-gray-500'}`}>
                {lang.label}
              </span>
              
              
            </button>
          );
        })}
      </div>
    </div>

      
      

      <div className="mt-6">
        <PrimaryButton onClick={handleNext}>
          Tiếp tục <ChevronRight size={20} />
        </PrimaryButton>
      </div>

      <div className="mt-4 text-center">
        <span className="text-gray-500 text-sm">Đã có tài khoản? </span>
        <button
          onClick={() => navigate("/login")}
          className="text-[#FF9EAA] font-bold text-sm hover:underline"
        >
          Đăng nhập ngay
        </button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="animate-fadeIn">
      <div className="flex items-center mb-6">
        <button onClick={handleBack} className="p-2 -ml-2 text-gray-400 hover:text-gray-600">
          <ChevronLeft />
        </button>
        <h2 className="font-serif text-2xl text-gray-800 font-bold ml-2">Thông tin</h2>
      </div>

      {/* [NEW] Chọn Loại người dùng (Tab Style) */}
      <div className="mb-6 bg-gray-100 p-1 rounded-xl flex">
        {['Cá nhân', 'Doanh nghiệp'].map((type) => (
          <button
            key={type}
            onClick={() => setFormData({ ...formData, userType: type as any })}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${formData.userType === type
              ? 'bg-white text-[#FF9EAA] shadow-sm'
              : 'text-gray-500 hover:bg-gray-200/50'
              }`}
          >
            {type === 'Cá nhân' ? <User size={16} /> : <Briefcase size={16} />}
            {type}
          </button>
        ))}
      </div>

      {/* [NEW] Chọn Giới tính */}
      <div className="mb-6">
        <label className="block text-gray-500 text-sm font-medium mb-2 ml-1">Giới tính</label>
        <div className="flex gap-4">
          {['Nam', 'Nữ', 'Khác'].map((g) => (
            <label key={g} className="flex items-center cursor-pointer group">
              <div className={`w-5 h-5 rounded-full border flex items-center justify-center mr-2 transition-all ${formData.gender === g ? 'border-[#FF9EAA] bg-[#FF9EAA]' : 'border-gray-300 bg-white group-hover:border-pink-200'
                }`}>
                {formData.gender === g && <div className="w-2 h-2 bg-white rounded-full" />}
              </div>
              <input
                type="radio"
                name="gender"
                value={g}
                checked={formData.gender === g}
                onChange={() => setFormData({ ...formData, gender: g as any })}
                className="hidden"
              />
              <span className={`text-sm ${formData.gender === g ? 'text-gray-800 font-medium' : 'text-gray-600'}`}>{g}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Phần Chọn Thành phố (Giữ nguyên cũ) */}
      <div className="mb-6">
        <label className="flex items-center gap-2 text-gray-500 text-sm font-medium mb-2 ml-1">
          <MapPin size={16} /> Nơi bạn đang sống
        </label>
        <div className="relative">
          <select
            className="w-full px-4 py-3.5 bg-white/80 border border-pink-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#FF9EAA] appearance-none text-gray-700 shadow-sm"
            value={formData.city}
            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
          >
            <option value="">Chọn thành phố...</option>
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="absolute right-4 top-4 pointer-events-none text-gray-400">▼</div>
        </div>
      </div>

      {/* Phần Sở thích (Giữ nguyên cũ, cắt bớt code cho gọn ở ví dụ này) */}
      <div className="mb-8">
        <label className="flex items-center gap-2 text-gray-500 text-sm font-medium mb-3 ml-1">
          <Heart size={16} /> Sở thích
        </label>
        <div className="grid grid-cols-2 gap-3">
          {interestList.map((item) => {
            const isSelected = formData.interests.includes(item.name);
            return (
              <button
                key={item.id}
                onClick={() => toggleInterest(item.name)}
                className={`py-3 px-4 rounded-xl text-sm font-medium transition-all flex items-center gap-2 justify-center border ${isSelected
                  ? 'bg-[#FF9EAA] text-white border-[#FF9EAA] shadow-pink-200 shadow-md'
                  : 'bg-white/60 text-gray-600 border-transparent hover:bg-white'
                  }`}
              >
                {/* Không cần span bọc font-family nữa, hiển thị trực tiếp item.icon */}
                <span className={isSelected ? "text-white" : "text-[#FF9EAA]"}>
                  {item.icon}
                </span>

                <span>{item.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex gap-3">
        <SecondaryButton onClick={handleBack} className="flex-1">Quay lại</SecondaryButton>
        <PrimaryButton onClick={handleNext} className="flex-[2]">Tiếp theo</PrimaryButton>
      </div>
    </div>
  );

  {/* Chọn Ngôn ngữ hiển thị */}


  // Nhớ import Trash2 từ 'lucide-react'

  const renderStep3 = () => (
    <div className="animate-fadeIn">
      {/* ... Header cũ ... */}
      <div className="flex items-center mb-6">
        <button onClick={handleBack} className="p-2 -ml-2 text-gray-400 hover:text-gray-600">
          <ChevronLeft />
        </button>
        <h2 className="font-serif text-2xl text-gray-800 font-bold ml-2">Cá nhân</h2>
      </div>

      <div className="flex flex-col items-center mb-8">
        <div className="relative group">
          {/* Vùng hiển thị Avatar */}
          <div className={`w-32 h-32 rounded-full border-4 border-white shadow-xl overflow-hidden flex items-center justify-center bg-pink-100 relative
            ${!formData.avatar ? 'p-6' : ''}`}>

            {formData.avatar ? (
              <img src={formData.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <div className="text-pink-300">
                <Camera size={40} />
              </div>
            )}

            {/* Overlay khi hover để nhắc user đổi ảnh */}
            <label className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-10">
              <span className="text-white text-xs font-bold">Đổi ảnh</span>
              <input type="file" className="hidden" accept="image/png, image/jpeg, image/jpg" onChange={handleAvatarChange} />
            </label>
          </div>

          {/* [NEW] Nút Upload (Camera Icon) ở góc - Chỉ hiện khi chưa có avatar */}
          {!formData.avatar && (
            <label className="absolute bottom-0 right-0 bg-[#FF9EAA] text-white p-2.5 rounded-full shadow-lg cursor-pointer hover:bg-[#ff8fab] transition-colors z-20">
              <Camera size={18} />
              <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
            </label>
          )}

          {/* [NEW] Nút Xóa (Trash Icon) - Chỉ hiện khi ĐÃ có avatar */}
          {formData.avatar && (
            <button
              onClick={removeAvatar}
              className="absolute bottom-0 right-0 bg-white text-red-500 border border-red-100 p-2.5 rounded-full shadow-lg hover:bg-red-50 transition-colors z-20"
              title="Xóa ảnh"
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
        <p className="mt-3 text-gray-500 text-sm">
          {formData.avatar ? "Ảnh đẹp lắm!" : "Chạm để tải ảnh đại diện (Max 5MB)"}
        </p>
      </div>

      {/* ... Phần Bio và Nút Submit giữ nguyên ... */}
      <div className="mb-8">
        <label className="block text-gray-500 text-sm font-medium mb-1.5 ml-1">Giới thiệu ngắn</label>
        <textarea
          className="w-full px-4 py-3 bg-white/80 border border-pink-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#FF9EAA] h-32 text-gray-700 resize-none shadow-sm placeholder-gray-400"
          placeholder="Hãy viết vài dòng về bản thân bạn..."
          value={formData.bio}
          onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
        ></textarea>
      </div>

      <PrimaryButton onClick={handleSubmit} disabled={isLoading}>
        {/* ... Giữ nguyên nội dung nút ... */}
        {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Hoàn tất <Sparkles size={18} /></>}
      </PrimaryButton>
    </div>
  );

  const renderSuccess = () => (
    <div className="animate-fadeIn text-center py-10">
      <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner text-green-500">
        <Check size={48} />
      </div>
      <h2 className="font-serif text-3xl font-bold text-gray-800 mb-2">Xin chào!</h2>
      <p className="text-gray-600 mb-8">Tài khoản của <span className="font-bold text-[#FF9EAA]">{formData.fullName || "bạn"}</span> đã sẵn sàng.</p>

      <div className="bg-white/60 p-4 rounded-2xl text-left text-sm text-gray-600 mb-8 shadow-sm">
        <p>📍 <strong>Khu vực:</strong> {formData.city || "Chưa chọn"}</p>
        <p className="mt-2">❤️ <strong>Sở thích:</strong> {formData.interests.length > 0 ? formData.interests.join(", ") : "Chưa chọn"}</p>
      </div>

     // Sửa lại nút bấm:
      <PrimaryButton onClick={() => {
        // KHÔNG CẦN localStorage.setItem("isAuthenticated", "true"); nữa
        // Chỉ cần chuyển trang, App.tsx tự biết user đã login
        navigate('/');
      }}>
        Khám phá ngay
      </PrimaryButton>
    </div>
  );
  // Hàm upload ảnh lên Cloudinary
  const uploadToCloudinary = async (file: File): Promise<string> => {
    const cloudName = "donf6ov1y"; // Ví dụ: demo123
    const uploadPreset = "japan_upload"; // Ví dụ: japan_app

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", "avatars"); // (Tuỳ chọn) Lưu vào thư mục avatars cho gọn

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();
      if (data.secure_url) {
        return data.secure_url; // Trả về link ảnh (https://...)
      } else {
        throw new Error("Không lấy được link ảnh");
      }
    } catch (error) {
      console.error("Lỗi upload Cloudinary:", error);
      throw error;
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col font-sans overflow-hidden">

      {/* --- 1. LOGO GÓC TRÁI --- */}
      <div className="fixed top-4 left-4 flex items-center gap-3 cursor-pointer z-30">
        <img src={LogoImg} alt="Logo" className="h-10 w-10 object-contain" />
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-semibold text-gray-900">AI</span>
          <span className="text-lg font-medium text-gray-900">ツアーガイド JP</span>
        </div>
      </div>

      {/* --- 2. ẢNH HEADER (GIỐNG LOGIN) --- */}
      <div className="relative w-full h-[40vh] lg:h-[45vh] flex-shrink-0 z-10">
        <div className="absolute inset-0 bg-black/10 z-10" />
        <img
          src={FujiImg}
          alt="Mount Fuji"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/10 to-transparent z-10 rounded-b-[40px] translate-y-[1px]" />
      </div>

      {/* --- 3. BACKGROUND SAKURA --- */}
      <SakuraBackground />

      {/* --- 4. FORM ĐÈ LÊN ẢNH HEADER --- */}
      <div className="flex-1 flex flex-col items-center justify-start px-4 pb-12 -mt-32 relative z-20 w-full">

        {/* Card Container giống login */}
        <div className="bg-white/40 backdrop-blur-xl border border-white/60 shadow-2xl 
      rounded-[32px] p-6 md:p-10 w-full max-w-2xl overflow-hidden relative">

          {/* Progress Bar */}
          {step <= 3 && (
            <div className="flex gap-2 mb-8 justify-center">
              {[1, 2, 3].map(i => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-500 ${step >= i ? "w-8 bg-[#FF9EAA]" : "w-2 bg-gray-300/50"
                    }`}
                />
              ))}
              {/* --- SỬA LỖI NGÀY SINH --- */}
              <style>{`
      /* 1. Kéo giãn icon lịch mặc định ra toàn bộ ô input */
      input[type="date"]::-webkit-calendar-picker-indicator {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        height: 100%;
        opacity: 0; /* 2. Làm nó trong suốt (biến mất) */
        cursor: pointer;
        z-index: 10; /* 3. Đè lên trên tất cả để nhận click */
      }
    `}</style>
            </div>
          )}

          {/* Form Content */}
          <div className="min-h-[400px]">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderSuccess()}
          </div>

        </div>

        {/* Footer */}
        <p className="text-center text-gray-400 text-xs mt-8 font-medium">
          © 2024 AI Tour Guide Inc.
        </p>
      </div>

      {/* --- Animation Styles --- */}
      <style>{`
      @keyframes float {
        0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
        10% { opacity: 1; }
        100% { transform: translateY(110vh) rotate(360deg); opacity: 0; }
      }
      .animate-float {
        animation-name: float;
        animation-timing-function: linear;
        animation-iteration-count: infinite;
      }
      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .animate-fadeIn {
        animation: fadeIn 0.4s ease-out forwards;
      }
    `}</style>
    </div>
  );
}