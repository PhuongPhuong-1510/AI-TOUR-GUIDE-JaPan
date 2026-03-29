import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  deleteDoc, doc // Thêm 2 cái này
} from 'firebase/firestore';
import { db } from '../../firebase'; // Thêm db
import {
  Grid, List, Heart, Plus, Camera, BookOpen, MapPin, MessageCircle,
  Volume2, VolumeX, Play, Lock, ChevronLeft, ChevronRight,
  Loader2, ChevronDown, MoreHorizontal, Edit2, Share2, Globe, Users,Trash2
} from 'lucide-react';
import DiaryComments from './DiaryComments'; // <--- ✅ IMPORT COMPONENT MỚI
import { handleShareContent } from '../../utils/shareUtils';
import CreateDiaryModal from './CreateDiaryModal';
import { UserProfileData } from '../../services/userService'; // Import type này
import { useAuth } from '../../context/AuthContext'; // Nhớ kiểm tra đường dẫn chuẩn

const hideScrollbarStyle = {
  scrollbarWidth: 'none' as const,
  msOverflowStyle: 'none' as const,
};





// --- 1. SỬA INTERFACE: Đổi 'comments' thành 'commentsCount' ---
interface PostType {
  id: string | number;
  src: string;
  type: 'image' | 'video';
  likes: number;
  commentsCount: number; // <--- SỬA TÊN Ở ĐÂY KHỚP VỚI DB
  privacy?: 'public' | 'friends' | 'private';
  createdAt?: any;
}

// 1. Cập nhật DiaryType để TypeScript hiểu các trường mới
interface DiaryType {
  id: string | number;
  title: string;
  excerpt: string;
  cover: string;
  date: string;
  likes: number;
  location: string;
  media?: { url: string; type: string }[];
  // 👇 THÊM CÁC TRƯỜNG NÀY
  userName?: string;
  userAvatar?: string;
  commentsCount?: number;
  sharesCount?: number;
  likedBy?: string[];
  privacy?: 'public' | 'friends' | 'private';
  createdAt?: any;
}

// 2. Thêm currentUser vào Props để hiển thị avatar của BẠN ở ô nhập liệu
interface ProfileContentTabsProps {
  currentUser: any; // <--- THÊM DÒNG NÀY
  loadMoreDiaries?: () => void;         // <--- Thêm ?
  hasMoreDiaries?: boolean;             // <--- Thêm ?
  isLoadingMoreDiaries?: boolean;       // <--- Thêm ?

  userData: UserProfileData | null; // <--- THÊM DÒNG NÀY (Dữ liệu từ Firestore)

  activeTab: 'post' | 'diary';
  setActiveTab: (tab: 'post' | 'diary') => void;
  posts: PostType[];
  diaries: DiaryType[];
  highlights: HighlightType[];
  handleCreatePost: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCreateHighlight: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCreateDiary: (title: string, files: File[], location: string, privacy: 'public' | 'friends' | 'private') => Promise<void>;
  onPostClick: (index: number) => void;
  loadMorePosts: () => void;
  hasMorePosts: boolean;
  isLoadingMore: boolean;
  onHighlightClick: (highlightData: any) => void;
  onHighlightMenu: (e: React.MouseEvent, highlight: any) => void;
  onLikeDiary: (diary: DiaryType) => void; // <--- THÊM HÀM NÀY
  onIncrementCommentCount: (diaryId: string | number) => void;
  readOnly?: boolean; // <--- QUAN TRỌNG NHẤT
}
interface HighlightType { id: string | number; title: string; cover: string; }
// Hàm xử lý Hashtag động (Hỗ trợ cả tiếng Việt có dấu)
const formatTextWithHashtags = (text?: string) => {
  if (!text) return "";

  // Regex này an toàn hơn cho cả Emoji và Tiếng Việt
  const parts = text.split(/(#[a-zA-Z0-9_À-ỹ]+)/g);

  return parts.map((part, index) => {
    if (part.startsWith('#')) {
      return (
        <span key={index} className="text-[#FF9EAA] font-semibold hover:underline cursor-pointer">
          {part}
        </span>
      );
    }
    // 🌟 Đảm bảo thẻ span chứa text bình thường cũng có class font-emoji hoặc thừa hưởng từ thẻ cha
    return <span key={index}>{part}</span>;
  });
};



// --- 2. SỬA COMPONENT CON VIDEO THUMBNAIL ---
// Nhận prop là commentsCount
const VideoThumbnail = ({ src, likes, commentsCount, onClick }: { src: string, likes: number, commentsCount: number, onClick: () => void }) => {
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted(!isMuted);
  };

  const handleHover = (play: boolean) => {
    if (videoRef.current) {
      if (play) videoRef.current.play().catch(() => { });
      else {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
    }
  };


  return (
    <div
      className="aspect-square relative group overflow-hidden bg-gray-900 cursor-pointer"
      onMouseEnter={() => handleHover(true)}
      onMouseLeave={() => handleHover(false)}
      onClick={onClick}
    >
      <video
        ref={videoRef}
        src={src}
        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
        muted={isMuted}
        loop
        playsInline
      />

      <button onClick={toggleMute} className="absolute top-2 right-2 z-20 p-2 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full text-white transition-all opacity-0 group-hover:opacity-100">
        {isMuted ? <VolumeX size={20} strokeWidth={1.5} /> : <Volume2 size={20} strokeWidth={1.5} className="text-[#FF9EAA]" />}
      </button>

      <div className="absolute top-3 left-3 z-10 group-hover:opacity-0 transition-opacity duration-300">
        <Play size={24} strokeWidth={1.5} className="text-white drop-shadow-md" />
      </div>

      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white font-bold pointer-events-none">
        <div className="flex items-center gap-2"><Heart size={24} strokeWidth={2} /><span className="text-lg">{likes}</span></div>

        {/* SỬA HIỂN THỊ COMMENTS COUNT */}
        <div className="flex items-center gap-2"><MessageCircle size={24} strokeWidth={2} /><span className="text-lg">{commentsCount}</span></div>
      </div>
    </div>
  );
};

const ProfileContentTabs: React.FC<ProfileContentTabsProps> = ({
  currentUser,
  userData,
  activeTab, setActiveTab, posts, diaries, highlights,
  handleCreatePost, handleCreateHighlight, handleCreateDiary,
  onPostClick, loadMorePosts, hasMorePosts, isLoadingMore, onHighlightClick, onHighlightMenu, onLikeDiary,
  onIncrementCommentCount, 
  readOnly = false, // Mặc định là false (cho phép sửa)
  loadMoreDiaries = () => {}, 
  hasMoreDiaries = false, 
  isLoadingMoreDiaries = false
}) => {
  const { userProfile } = useAuth();
  const [isCreateDiaryOpen, setIsCreateDiaryOpen] = useState(false);

  const [searchParams] = useSearchParams();

  // Tự động cuộn đến Nhật ký nếu có ID trên URL
  useEffect(() => {
    const diaryIdFromUrl = searchParams.get('diaryId');
    if (activeTab === 'diary' && diaryIdFromUrl) {
      setTimeout(() => {
        const element = document.getElementById(`diary-${diaryIdFromUrl}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          // Thêm hiệu ứng nhấp nháy nhẹ để user biết mình đang xem bài nào
          element.classList.add('ring-4', 'ring-[#FF9EAA]/50');
          setTimeout(() => element.classList.remove('ring-4', 'ring-[#FF9EAA]/50'), 2000);
        }
      }, 500); // Đợi DOM render xong mới cuộn
    }
  }, [searchParams, activeTab, diaries]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeCommentIds, setActiveCommentIds] = useState<string[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // 2. Hàm xử lý xóa Nhật ký (Dùng chung logic với Post)
  const handleDeleteDiary = async (diaryId: string) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa nhật ký này không?")) {
      try {
        await deleteDoc(doc(db, 'diaries', diaryId));
        // Thông báo thành công nếu bạn có Toast
        console.log("Xóa nhật ký thành công");
      } catch (error) {
        console.error("Lỗi khi xóa nhật ký:", error);
        alert("Không thể xóa nhật ký lúc này.");
      }
    }
  };

  const formatTimeAgo = (timestamp: any) => {
    if (!timestamp) return "Vừa xong";

    // Chuyển đổi timestamp của Firebase sang Date object
    const date = timestamp?.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "Vừa xong";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} phút trước`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} giờ trước`;
    return date.toLocaleDateString('vi-VN');
  };

  // Thêm hàm toggle này
  const toggleCommentSection = (id: string | number) => {
    const strId = String(id);
    setActiveCommentIds(prev =>
      prev.includes(strId)
        ? prev.filter(item => item !== strId) // Đóng nếu đang mở
        : [...prev, strId] // Mở nếu đang đóng
    );
  };

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };
  // Component hiển thị lưới ảnh kiểu Facebook cho phần hiển thị (View-only)
  const DiaryImageGrid = ({ media }: { media: { url: string, type: string }[] }) => {
    if (!media || media.length === 0) return null;

    const count = media.length;
    const displayMedia = media.slice(0, 4); // Chỉ lấy tối đa 4 ảnh để render grid
    const remaining = count - 4;

    // Logic chia Grid
    let gridClass = "grid gap-1 rounded-lg overflow-hidden mt-3 border border-gray-100";
    if (count === 1) gridClass += " grid-cols-1";
    else if (count === 2) gridClass += " grid-cols-2 h-[300px]"; // 2 ảnh chia đôi
    else if (count === 3) gridClass += " grid-cols-2 h-[400px]"; // 3 ảnh (xử lý css riêng bên dưới)
    else gridClass += " grid-cols-2 h-[400px]"; // 4 ảnh chia đều

    return (
      <div className={gridClass}>
        {displayMedia.map((item, index) => {
          let itemClass = "relative overflow-hidden bg-gray-100 cursor-pointer group";

          // Xử lý kích thước từng ô
          if (count === 1) {
            itemClass += " aspect-video max-h-[500px]"; // 1 ảnh thì full
          } else if (count === 3 && index === 0) {
            itemClass += " row-span-2 h-full"; // 3 ảnh: Ảnh đầu to, 2 ảnh sau nhỏ
          } else {
            itemClass += " h-full w-full object-cover";
          }

          return (
            <div key={index} className={itemClass}>
              {item.type === 'video' ? (
                <video src={item.url} className="w-full h-full object-cover" controls />
              ) : (
                <img src={item.url} alt="content" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              )}

              {/* Lớp phủ hiển thị số lượng ảnh còn lại ở ảnh thứ 4 */}
              {index === 3 && remaining > 0 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="text-white text-3xl font-bold">+{remaining}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [highlights]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 300;
      scrollRef.current.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* 1. HIGHLIGHTS */}
      <div className="relative group/scroll mb-2 px-4 md:px-0">
        {canScrollLeft && (
          <button onClick={() => scroll('left')} className="absolute left-0 top-[36px] -translate-y-1/2 z-10 bg-white/80 backdrop-blur-sm border border-gray-200 text-gray-600 rounded-full p-1.5 shadow-md hover:scale-110 transition-all hidden md:flex"><ChevronLeft size={20} /></button>
        )}
        {canScrollRight && (
          <button onClick={() => scroll('right')} className="absolute right-0 top-[36px] -translate-y-1/2 z-10 bg-white/80 backdrop-blur-sm border border-gray-200 text-gray-600 rounded-full p-1.5 shadow-md hover:scale-110 transition-all hidden md:flex"><ChevronRight size={20} /></button>
        )}

        <div ref={scrollRef} onScroll={checkScroll} className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide scroll-smooth" style={hideScrollbarStyle}>
          <label className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group">
            <div className="w-[68px] h-[68px] rounded-full border-[1.5px] border-dashed border-gray-300 flex items-center justify-center bg-gray-50 text-gray-400 group-hover:text-[#FF9EAA] group-hover:border-[#FF9EAA] transition-all duration-300">
              <Plus size={24} strokeWidth={1.5} />
            </div>
            <span className="text-[11px] font-medium text-gray-400 tracking-wide">Mới</span>
            <input type="file" hidden accept="image/*" onChange={handleCreateHighlight} />
          </label>

          {highlights.map(hl => (
            <div key={hl.id} className="flex flex-col items-center gap-2 flex-shrink-0 relative group/hl">

              {/* VÒNG TRÒN ẢNH (Click để xem) */}
              <div
                onClick={() => onHighlightClick(hl)}
                className="w-[72px] h-[72px] rounded-full p-[2px] bg-gradient-to-tr from-[#FF9EAA] to-white border border-gray-100 shadow-sm cursor-pointer hover:scale-105 transition-transform duration-300 relative overflow-visible"
              >
                <div className="w-full h-full rounded-full border-2 border-white overflow-hidden relative">
                  <img src={hl.cover} alt={hl.title} className="w-full h-full object-cover" />

                  {/* Lớp phủ mờ khi hover (Tạo cảm giác click được) */}
                  <div className="absolute inset-0 bg-black/10 opacity-0 group-hover/hl:opacity-100 transition-opacity rounded-full"></div>
                </div>

                {/* --- NÚT MENU (...) MỚI --- */}
                {/* Vị trí: Góc phải dưới, đè lên viền */}
                {/* Style: Trắng, bóng đổ, icon xám nhẹ */}
                <button
                  onClick={(e) => {
                    e.stopPropagation(); // Ngăn mở viewer
                    onHighlightMenu(e, hl);
                  }}
                  className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.15)] border border-gray-100 opacity-0 group-hover/hl:opacity-100 transition-all duration-200 hover:bg-gray-50 z-20"
                  title="Tùy chọn"
                >
                  <Edit2 size={14} className="text-gray-500" />
                </button>

              </div>

              {/* Tên Highlight */}
              <span className="text-xs font-medium text-gray-700 truncate max-w-[74px] text-center mt-1 cursor-pointer hover:text-[#FF9EAA] transition-colors" onClick={() => onHighlightClick(hl)}>
                {hl.title}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. TAB SWITCHER */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl -mx-6 px-6 md:mx-0 md:px-0 pt-2 pb-2 mb-6 border-b border-gray-100">
        <div className="flex justify-center items-center gap-12">
          <button onClick={() => setActiveTab('post')} className="group relative py-3 flex flex-col items-center justify-center gap-1 min-w-[60px]">
            <Grid size={20} strokeWidth={1.5} className={`transition-colors duration-300 ${activeTab === 'post' ? 'text-[#FF9EAA]' : 'text-gray-400 group-hover:text-gray-600'}`} />
            <span className={`text-[10px] font-bold uppercase tracking-[0.15em] transition-colors duration-300 ${activeTab === 'post' ? 'text-gray-800' : 'text-gray-400'}`}>Khoảnh khắc</span>
            {activeTab === 'post' && <span className="absolute bottom-0 w-4 h-[2px] bg-[#FF9EAA] rounded-full animate-fadeInScale" />}
          </button>

          <button onClick={() => setActiveTab('diary')} className="group relative py-3 flex flex-col items-center justify-center gap-1 min-w-[60px]">
            <div className="relative">
              <List size={20} strokeWidth={1.5} className={`transition-colors duration-300 ${activeTab === 'diary' ? 'text-[#FF9EAA]' : 'text-gray-400 group-hover:text-gray-600'}`} />
              {diaries.length > 0 && activeTab !== 'diary' && <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#FF9EAA] rounded-full ring-2 ring-white"></span>}
            </div>
            <span className={`text-[10px] font-bold uppercase tracking-[0.15em] transition-colors duration-300 ${activeTab === 'diary' ? 'text-gray-800' : 'text-gray-400'}`}>Nhật ký</span>
            {activeTab === 'diary' && <span className="absolute bottom-0 w-4 h-[2px] bg-[#FF9EAA] rounded-full animate-fadeInScale" />}
          </button>

          <button className="group relative py-3 flex flex-col items-center justify-center gap-1 min-w-[60px]">
            <Heart size={20} strokeWidth={1.5} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400 group-hover:text-gray-600 transition-colors">Đã lưu</span>
          </button>
        </div>
      </div>

      {/* 3. CONTENT */}
      <div className="min-h-[800px] animate-fadeIn">

        {activeTab === 'post' && (
          <div className="pb-8">
            <div className="grid grid-cols-3 gap-0.5 md:gap-4">
              <label className="aspect-square flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer group border border-gray-100">
                <Camera size={24} strokeWidth={1.5} className="text-gray-300 group-hover:text-[#FF9EAA] transition-colors" />
                <input type="file" hidden accept="image/*,video/*" onChange={handleCreatePost} />
              </label>

              {/* 3. SỬA LOGIC RENDER POSTS */}
              {posts.map((post, index) => (
                post.type === 'video' ? (
                  <VideoThumbnail
                    key={post.id}
                    src={post.src}
                    likes={post.likes}
                    // Truyền đúng trường commentsCount (hoặc 0 nếu chưa có)
                    commentsCount={post.commentsCount || 0}
                    onClick={() => onPostClick(index)}
                  />
                ) : (
                  <div
                    key={post.id}
                    className="aspect-square relative group overflow-hidden bg-gray-200 cursor-pointer"
                    onClick={() => onPostClick(index)}
                  >
                    <img
                      src={post.src}
                      alt="Post"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => (e.target as HTMLImageElement).src = "https://placehold.co/400?text=Error"}
                    />

                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white font-bold pointer-events-none">
                      <div className="flex items-center gap-2">
                        <Heart size={24} strokeWidth={2} />
                        <span className="text-lg">{post.likes}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MessageCircle size={24} strokeWidth={2} />
                        {/* Hiển thị commentsCount */}
                        <span className="text-lg">{post.commentsCount || 0}</span>
                      </div>
                    </div>
                  </div>
                )
              ))}
            </div>

            {hasMorePosts && (
              <div className="flex justify-center mt-6">
                <button onClick={loadMorePosts} disabled={isLoadingMore} className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-sm rounded-full transition-all disabled:opacity-50">
                  {isLoadingMore ? <><Loader2 size={16} className="animate-spin" /> Đang tải...</> : <><ChevronDown size={16} /> Xem thêm</>}
                </button>
              </div>
            )}

            {!hasMorePosts && posts.length > 10 && (
              <div className="text-center text-xs text-gray-400 mt-8">Bạn đã xem hết tất cả khoảnh khắc 🎉</div>
            )}
          </div>
        )}

        {/* TAB LIST (NHẬT KÝ) - Giữ nguyên */}
        {/* TAB LIST (NHẬT KÝ - FACEBOOK STYLE) */}
        {activeTab === 'diary' && (
          <div className="max-w-3xl mx-auto py-4">
            {/* Nút viết bài mới (Chỉ hiện cho Chủ nhà) */}
            {!readOnly && (
              <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border border-gray-100">
                  <img
                    src={userData?.photoURL || currentUser?.photoURL || "https://i.pravatar.cc/150"}
                    alt="me"
                    className="w-full h-full object-cover"
                    onError={(e) => (e.target as HTMLImageElement).src = "https://i.pravatar.cc/150"}
                  />
                </div>
                <button
                  onClick={() => setIsCreateDiaryOpen(true)}
                  className="flex-1 text-left px-4 py-2.5 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors text-sm font-medium"
                >
                  Bạn đang nghĩ gì thế?
                </button>
              </div>
            )}

            {/* Danh sách bài Nhật ký */}
            {diaries.map((diary, index) => {

              const isOwner = currentUser?.uid === (diary as any).userId || currentUser?.uid === userData?.uid;
              

              const finalAvatar = userData?.photoURL || diary.userAvatar || "https://i.pravatar.cc/150";
              const finalName = userData?.fullName || diary.userName || "Người dùng";
              const isLiked = diary.likedBy?.includes(currentUser?.uid);


              return (
                <div key={diary.id}
                  id={`diary-${diary.id}`}
                  className="bg-white mb-6 rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-gray-100 overflow-hidden">

                  {/* 1. HEADER: User Info */}
                  <div className="p-4 pb-2 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden cursor-pointer border border-gray-100 relative">

                        {/* ✅ SỬA: Thay src={diary.userAvatar} bằng src={finalAvatar} */}
                        <img
                          src={finalAvatar}
                          alt="user"
                          className="w-full h-full object-cover"
                          onError={(e) => (e.target as HTMLImageElement).src = "https://i.pravatar.cc/150"}
                        />

                      </div>
                      <div>
                        {/* ✅ SỬA: Tên người đăng */}
                        <h3 className="font-bold text-gray-900 text-[15px] cursor-pointer hover:underline leading-tight">
                          {/* Cũng áp dụng logic ưu tiên cho Tên */}
                          {finalName}
                        </h3>

                        {/* --- Để nguyên phần bên dưới --- */}
                        <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5">
                          <span className="text-gray-500 font-medium">
                            {formatTimeAgo(diary.createdAt)}
                          </span>
                          <span>•</span>
                          {diary.location && (
                            <>
                              <span className="flex items-center gap-0.5 text-gray-500">
                                <MapPin size={10} /> {diary.location}
                              </span>
                              <span>•</span>
                            </>
                          )}

                          {/* 🌟 LOGIC HIỂN THỊ ICON QUYỀN RIÊNG TƯ MỚI */}
                          <div className="flex items-center gap-1">
                            {diary.privacy === 'private' ? (
                              <span className="flex items-center gap-1 text-amber-600 font-medium">
                                <Lock size={11} strokeWidth={2.5} /> Chỉ mình tôi
                              </span>
                            ) : diary.privacy === 'friends' ? (
                              <span className="flex items-center gap-1 text-blue-500 font-medium">
                                <Users size={11} strokeWidth={2.5} /> Bạn bè
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-gray-400">
                                <Globe size={11} strokeWidth={2.5} /> Công khai
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 relative">
    {/* Nút Ba Chấm */}
    {!readOnly && isOwner && (
        <div className="relative">
            <button 
                onClick={() => setOpenMenuId(openMenuId === String(diary.id) ? null : String(diary.id))}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
                <MoreHorizontal size={20} />
            </button>

            {/* DROPDOWN MENU */}
            {openMenuId === String(diary.id) && (
                <>
                    {/* Lớp phủ để click ra ngoài thì đóng menu */}
                    <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setOpenMenuId(null)}
                    ></div>
                    
                    <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-gray-100 shadow-xl rounded-xl overflow-hidden z-50 py-1 animate-fadeInScale">
                        <button
                            onClick={() => {
                                handleDeleteDiary(String(diary.id));
                                setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors font-medium"
                        >
                            <Trash2 size={16} />
                            Xóa nhật ký
                        </button>
                    </div>
                </>
            )}
        </div>
    )}
</div>
                  </div>

                  {/* 2. BODY: Caption */}
                  <div className="px-4 py-1">
                    <p className={`font-emoji text-gray-800 whitespace-pre-line leading-relaxed ${diary.title.length < 50 ? 'text-lg font-medium' : 'text-[15px]'}`}>
                      {formatTextWithHashtags(diary.title)}
                    </p>
                  </div>

                  {/* 3. MEDIA */}
                  {(diary.media && diary.media.length > 0) ? (
                    <DiaryImageGrid media={diary.media} />
                  ) : diary.cover ? (
                    <div className="mt-3">
                      <img src={diary.cover} className="w-full h-auto max-h-[600px] object-cover" alt="cover" />
                    </div>
                  ) : null}

                  {/* 4. FOOTER */}
                  <div className="px-4 py-3">
                    <div className="flex items-center justify-between text-xs text-gray-500 pb-3 border-b border-gray-100">

                      {diary.likes > 0 ? (
                        <div className="flex items-center gap-1">
                          <div className="p-1 bg-[#FE2C55] rounded-full text-white">
                            <Heart size={10} fill="currentColor" />
                          </div>
                          <span>{diary.likes} người thích</span>
                        </div>
                      ) : (
                        <div></div>
                      )}
                      <div className="flex gap-3">
                        <span>{diary.commentsCount || 0} bình luận</span>
                        <span>{diary.sharesCount || 0} chia sẻ</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 mt-1">
                      <button
                        onClick={() => onLikeDiary(diary)} // Gọi hàm xử lý
                        className={`
                        flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-50 rounded-lg font-medium text-sm transition-colors group
                        ${isLiked ? 'text-[#FE2C55]' : 'text-gray-600'} 
                      `}
                      >
                        <Heart size={18} className="group-hover:text-[#FE2C55]" /> Thích
                      </button>
                      <button
                        onClick={() => toggleCommentSection(diary.id)} // 👈 THÊM DÒNG NÀY
                        className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-50 rounded-lg text-gray-600 font-medium text-sm transition-colors group"
                      >
                        <MessageCircle size={18} className="group-hover:text-blue-500" /> Bình luận
                      </button>
                      <button
                        onClick={() => {
                          try {
                            const origin = window.location.origin;

                            // Logic: Khách xem thì lấy path hiện tại, Chủ xem thì tạo path Public
                            const path = readOnly
                              ? window.location.pathname
                              : `/user/${currentUser?.uid || ''}`;

                            // Tạo link an toàn có chứa param của nhật ký
                            const finalShareUrl = new URL(`${path}?ptab=diary&diaryId=${diary.id}`, origin).toString();

                            handleShareContent(
                              finalName + " đã đăng một nhật ký",
                              diary.title,
                              finalShareUrl
                            );
                          } catch (error) {
                            console.error("Lỗi tạo link share:", error);
                          }
                        }}
                        className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-50 rounded-lg text-gray-600 font-medium text-sm transition-colors"
                      >
                        <Share2 size={18} /> Chia sẻ
                      </button>
                    </div>
                  </div>
                  {activeCommentIds.includes(String(diary.id)) && (
                    <DiaryComments
                      diaryId={diary.id}
                      currentUser={currentUser}
                      // 🌟 ĐÃ SỬA: Luôn lấy Avatar và Tên từ "Hồ sơ xịn" trong Context
                      userAvatar={userProfile?.photoURL || "https://i.pravatar.cc/150"}
                      userName={userProfile?.fullName || "Người dùng"}
                      onCommentAdded={() => {
                        onIncrementCommentCount(diary.id);
                      }}
                    />
                  )}
                </div>
              );
            })}

            {/* NÚT XEM THÊM CHO NHẬT KÝ */}
            {hasMoreDiaries && diaries.length > 0 && (
              <div className="flex justify-center mt-2 mb-8">
                <button 
                  onClick={loadMoreDiaries} 
                  disabled={isLoadingMoreDiaries} 
                  className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-sm rounded-full transition-all disabled:opacity-50"
                >
                  {isLoadingMoreDiaries ? (
                    <><Loader2 size={16} className="animate-spin" /> Đang tải...</>
                  ) : (
                    <><ChevronDown size={16} /> Xem thêm nhật ký</>
                  )}
                </button>
              </div>
            )}

            {!hasMoreDiaries && diaries.length > 10 && (
              <div className="text-center text-xs text-gray-400 mt-6 mb-8">Bạn đã xem hết tất cả nhật ký 🎉</div>
            )}

            {diaries.length === 0 && (
              <div className="text-center py-10">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-400">
                  <BookOpen size={24} />
                </div>
                <p className="text-gray-500 font-medium">Chưa có nhật ký nào</p>
                <p className="text-sm text-gray-400">Hãy chia sẻ khoảnh khắc đầu tiên của bạn</p>
              </div>
            )}
          </div>
        )}
        <CreateDiaryModal
          isOpen={isCreateDiaryOpen}
          onClose={() => setIsCreateDiaryOpen(false)}
          onSubmit={async (caption, files, location, privacy) => { // 🌟 Thêm location ở đây
            console.log("🚀 [TRẠM 2 - PAGE] ProfilePage nhận được privacy:", privacy); // <--- THÊM DÒNG NÀY
            await handleCreateDiary(caption, files, location, privacy);
            setIsCreateDiaryOpen(false);
          }}
        />

      </div>
    </>
  );
};

export default ProfileContentTabs;