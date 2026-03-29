// src/components/profile/ProfileHeader.tsx
import React, { useRef } from 'react';
import { MapPin, Calendar, Link as LinkIcon, Edit3, Loader2, Camera, Share2, UserPlus, UserCheck, MessageCircle } from 'lucide-react';
import { UserProfileData } from '../../services/userService';
import { handleShareContent } from '../../utils/shareUtils'
interface ProfileHeaderProps {
  userData: UserProfileData;
  currentUser: any;
  totalContentCount: number;
  uploadingAvatar: boolean;
  uploadingCover: boolean;
  onImageChange: (e: React.ChangeEvent<HTMLInputElement>, type: 'photoURL' | 'coverPhotoURL') => void;
  onEditProfile: () => void;
  readOnly?: boolean;      // Prop cho chế độ xem
  isFollowing?: boolean;   // Prop trạng thái theo dõi
  onFollow?: () => void;   // Prop hàm xử lý theo dõi
  onMessage?: () => void;
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  userData,
  currentUser,
  totalContentCount,
  uploadingAvatar,
  uploadingCover,
  onImageChange,
  onEditProfile,
  readOnly = false,
  isFollowing = false,
  onFollow,
  onMessage
}) => {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const totalPosts = totalContentCount;

  const displayInfo = {
    name: userData.fullName || "Người dùng mới",
    username: userData.username || `@${currentUser?.email?.split('@')[0] || 'unknown'}`,
    avatar: userData.photoURL || "https://i.pravatar.cc/150",
    cover: userData.coverPhotoURL || "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80",
    bio: userData.bio || "Chưa có tiểu sử.",
    location: userData.city || "Chưa cập nhật",
    website: userData.website || "",
    joinDate: userData.createdAt ? new Date(userData.createdAt.seconds * 1000).toLocaleDateString('vi-VN') : "Mới đây",
    stats: userData.stats || { followers: 0, following: 0 }
  };

  return (
    <>
      <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={(e) => onImageChange(e, 'photoURL')} />
      <input type="file" ref={coverInputRef} className="hidden" accept="image/*" onChange={(e) => onImageChange(e, 'coverPhotoURL')} />

      {/* CONTAINER CHÍNH */}
      <div className="max-w-5xl mx-auto bg-white/80 backdrop-blur-2xl border border-white/60 rounded-[32px] overflow-hidden shadow-sm mb-8">

        {/* === 1. ẢNH BÌA (COVER) === */}
        {/* === 1. ẢNH BÌA (COVER) === */}
        <div className="h-48 md:h-60 w-full relative group overflow-hidden">
          <img src={displayInfo.cover} alt="Cover" className="w-full h-full object-cover opacity-95" />

          {/* Lớp phủ đen khi hover */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all pointer-events-none"></div>

          {uploadingCover && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm z-20">
              <Loader2 className="animate-spin text-white" size={32} />
            </div>
          )}

          {/* Nút upload ảnh bìa - Thêm z-10 để đảm bảo nổi lên trên lớp phủ */}
          {!readOnly && (
            <button
              type="button" // Đảm bảo xác định rõ kiểu button
              onClick={(e) => {
                e.stopPropagation(); // Ngăn sự kiện nổi bọt
                coverInputRef.current?.click();
              }}
              disabled={uploadingCover}
              className="absolute bottom-4 right-4 z-10 bg-black/40 hover:bg-black/60 backdrop-blur-md p-2.5 rounded-full text-white transition-all opacity-0 group-hover:opacity-100 shadow-lg cursor-pointer"
            >
              <Camera size={20} />
            </button>
          )}
        </div>

        <div className="px-6 md:px-10 pb-8 relative">

          {/* === 2. AVATAR & BUTTONS === */}
          <div className="flex justify-between items-end -mt-16 md:-mt-20 mb-4">

            {/* AVATAR */}
            <div className="relative group/avatar">
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-[5px] border-white shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden bg-white">
                <img src={displayInfo.avatar} alt="Avatar" className="w-full h-full object-cover" />
                {uploadingAvatar && <div className="absolute inset-0 flex items-center justify-center bg-black/30"><Loader2 className="text-white animate-spin" /></div>}

                {/* Chỉ hiện nút upload avatar nếu KHÔNG PHẢI chế độ ReadOnly */}
                {!readOnly && (
                  <div onClick={() => avatarInputRef.current?.click()} className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 cursor-pointer transition-opacity">
                    <Camera className="text-white" size={24} />
                  </div>
                )}
              </div>
            </div>

            {/* BUTTONS: Xử lý logic hiển thị nút */}
            <div className="flex gap-3 mb-1">
              <button
                onClick={() => {
                  try {
                    // 1. Lấy gốc URL (VD: http://localhost:3000)
                    const origin = window.location.origin;

                    // 2. Xác định đuôi URL tùy theo Chủ hay Khách
                    const path = readOnly
                      ? window.location.pathname + window.location.search
                      : `/user/${currentUser?.uid || ''}`;

                    // 3. TUYỆT CHIÊU: Dùng new URL() để ép trình duyệt chuẩn hóa link tuyệt đối
                    // Cách này đảm bảo 100% không bao giờ dính lỗi "Invalid URL"
                    const finalShareUrl = new URL(path, origin).toString();

                    console.log("Link đã chuẩn hóa an toàn:", finalShareUrl);

                    // 4. Gọi hàm share
                    handleShareContent(
                      "Trang cá nhân của " + displayInfo.name,
                      "Hãy xem trang cá nhân của tôi nhé!",
                      finalShareUrl
                    );
                  } catch (error) {
                    console.error("Lỗi khi tạo link share:", error);
                  }
                }}
                className="w-10 h-10 flex items-center justify-center bg-white border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 shadow-sm transition-colors"
              >
                <Share2 size={18} />
              </button>
              {!readOnly ? (
                // --- CASE 1: TRANG CÁ NHÂN (Hiển thị nút Edit) ---
                <button onClick={onEditProfile} className="h-10 px-5 bg-[#FF9EAA] hover:bg-[#ff8fab] text-white rounded-xl font-bold shadow-md shadow-pink-200 transition-all flex items-center gap-2 text-sm">
                  <Edit3 size={16} /> <span>Chỉnh sửa</span>
                </button>
              ) : (
                // --- CASE 2: TRANG PUBLIC (Hiển thị nút Follow/Message) ---
                <>
                  <button
                    onClick={onFollow}
                    className={`h-10 px-5 rounded-xl font-bold shadow-md transition-all flex items-center gap-2 text-sm ${isFollowing
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200 shadow-sm'
                        : 'bg-[#FF9EAA] text-white hover:bg-[#ff8fab] shadow-pink-200'
                      }`}
                  >
                    {isFollowing ? (
                      <><UserCheck size={16} /> <span>Đang theo dõi</span></>
                    ) : (
                      <><UserPlus size={16} /> <span>Theo dõi</span></>
                    )}
                  </button>

                  <button
                    onClick={onMessage}
                    className="h-10 px-5 bg-white text-gray-700 border border-gray-200 rounded-xl font-bold shadow-sm hover:bg-gray-50 transition-all flex items-center gap-2 text-sm"
                  >
                    <MessageCircle size={16} /> <span>Nhắn tin</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* === 3. THÔNG TIN CÁ NHÂN === */}
          <div className="flex flex-col items-start gap-4">

            {/* Tên & Bio */}
            <div>
              <div className="flex flex-col md:flex-row md:items-baseline gap-1 md:gap-3">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{displayInfo.name}</h1>
                <p className="text-sm md:text-base text-gray-500 font-medium">{displayInfo.username}</p>
              </div>
              <div className={`mt-2 text-base text-gray-700 leading-relaxed max-w-2xl whitespace-pre-line ${!userData.bio ? 'italic text-gray-400' : ''}`}>
                {displayInfo.bio}
              </div>
            </div>

            {/* Meta Info */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-500">
              <div className="flex items-center gap-1.5 hover:text-gray-800 transition-colors">
                <MapPin size={16} strokeWidth={1.5} className="text-gray-400" />
                {displayInfo.location}
              </div>

              {displayInfo.website ? (
                <div className="flex items-center gap-1.5">
                  <LinkIcon size={16} strokeWidth={1.5} className="text-gray-400" />
                  <a href={displayInfo.website} target="_blank" rel="noreferrer" className="hover:text-[#FF9EAA] hover:underline transition-colors max-w-[200px] truncate">
                    {displayInfo.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              ) : (
                // Chỉ hiện nút thêm website nếu KHÔNG PHẢI readOnly
                !readOnly && (
                  <div className="flex items-center gap-1.5 text-gray-400 cursor-pointer hover:text-[#FF9EAA]" onClick={onEditProfile}>
                    <LinkIcon size={16} strokeWidth={1.5} /> Thêm website
                  </div>
                )
              )}

              <div className="flex items-center gap-1.5">
                <Calendar size={16} strokeWidth={1.5} className="text-gray-400" />
                <span>Tham gia {displayInfo.joinDate}</span>
              </div>
            </div>

            {/* === 4. STATS BOX === */}
            <div className="w-full md:w-auto bg-gray-50/80 rounded-2xl p-5 mt-2 border border-gray-100 min-w-[320px]">
              <div className="grid grid-cols-3 divide-x divide-gray-200">
                <div className="flex flex-col items-center px-4">
                  <span className="font-bold text-xl text-gray-900">{totalPosts}</span>
                  <span className="text-xs text-gray-500 mt-1 uppercase tracking-wider font-semibold">Bài đăng</span>
                </div>

                <div className="flex flex-col items-center px-4">
                  {/* 🌟 HIỆN FOLLOWERS */}
                  <span className="font-bold text-xl text-gray-900">{displayInfo.stats.followers}</span>
                  <span className="text-xs text-gray-500 mt-1 uppercase tracking-wider font-semibold">Theo dõi</span>
                </div>

                <div className="flex flex-col items-center px-4">
                  {/* 🌟 HIỆN FOLLOWING (Hết lỗi hiện trùng followers) */}
                  <span className="font-bold text-xl text-gray-900">{displayInfo.stats.following}</span>
                  <span className="text-xs text-gray-500 mt-1 uppercase tracking-wider font-semibold text-center leading-tight">Đang theo dõi</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default ProfileHeader;