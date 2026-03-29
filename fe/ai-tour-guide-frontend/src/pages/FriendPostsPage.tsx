import React, { useState } from 'react';
import { 
  Search, Bell, MessageCircle, Heart, MapPin, 
  Plus, MoreHorizontal, Image as ImageIcon, Smile, Send
} from 'lucide-react';

// --- 1. CẤU HÌNH DỮ LIỆU MẪU (MOCK DATA) ---

const MOCK_POSTS = [
  {
    id: 1,
    user: { name: "Nguyễn Thị Trang", avatar: "https://i.pravatar.cc/150?u=a042581f4e29026024d" },
    time: "2 giờ trước",
    content: "Đây là bài viết đầu tiên của mình trên AI Tour Guide! 🌸\nMình rất thích không khí mùa xuân ở Nhật Bản, mọi thứ thật yên bình.",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&q=80",
    likes: 45,
    comments: 12,
    isLiked: true,
  },
  {
    id: 2,
    user: { name: "Trần Văn Nam", avatar: "https://i.pravatar.cc/150?u=a042581f4e29026704d" },
    time: "7 giờ trước",
    content: "Có ai cùng sở thích đọc sách ở những quán cafe yên tĩnh không? ☕\nHôm nay mình tìm được một quán rất chill ở Kyoto.",
    likes: 78,
    comments: 5,
    isLiked: false,
  },
  {
    id: 3,
    user: { name: "Lê Thu Hằng", avatar: "https://i.pravatar.cc/150?u=a04258114e29026302d" },
    time: "1 ngày trước",
    content: "Chuyến đi Osaka thật tuyệt vời! Đồ ăn ngon, người dân thân thiện. Sẽ quay lại sớm thôi 🥰",
    likes: 120,
    comments: 24,
    isLiked: false,
  }
];

const SUGGESTED_USERS = [
  { id: 1, name: "Lê Thu Hằng", distance: "266m", avatar: "https://i.pravatar.cc/150?u=a04258114e29026302d" },
  { id: 2, name: "Trần Vân", distance: "278m", avatar: "https://i.pravatar.cc/150?u=a04258a2462d826712d" },
  { id: 3, name: "Ngọc Ke", distance: "25km", avatar: "https://i.pravatar.cc/150?u=124258a2462d826712d" },
  { id: 4, name: "Thành Ti", distance: "29km", avatar: "https://i.pravatar.cc/150?u=444258a2462d826712d" },
];

const TAGS = ["Sở thích", "Giới tính", "Địa điểm", "Ẩm thực", "Anime"];

// --- 2. CÁC COMPONENTS NHỎ ---

// Background Hoa Anh Đào (Giữ nguyên từ trang Login)
const SakuraBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-gradient-to-b from-[#FFF0F5] via-[#FFF5F7] to-[#FFE4E1]">
    {[...Array(10)].map((_, i) => (
      <div
        key={i}
        className="absolute animate-float opacity-40"
        style={{
          top: `${Math.random() * 100}%`,
          left: `${Math.random() * 100}%`,
          animationDuration: `${15 + Math.random() * 20}s`,
          transform: `rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random()})`
        }}
      >
        <svg width="30" height="30" viewBox="0 0 24 24" fill="#FFB7C5">
          <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
        </svg>
      </div>
    ))}
  </div>
);

// Navbar
const Navbar = () => (
  <nav className="sticky top-0 z-50 bg-white/70 backdrop-blur-md border-b border-white/60 shadow-sm px-4 py-3 mb-6">
    <div className="max-w-6xl mx-auto flex items-center justify-between">
      {/* Logo */}
      <div className="flex items-center gap-2 cursor-pointer group">
        <div className="text-[#FF9EAA] group-hover:rotate-12 transition-transform duration-300">
           <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
             <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
           </svg>
        </div>
        <span className="text-gray-700 font-bold text-xl tracking-wide">AI ツアーガイド</span>
      </div>

      {/* Desktop Menu */}
      <div className="hidden md:flex items-center gap-8 font-medium text-gray-600">
        {['Trang chủ', 'Khám phá', 'Bài viết', 'Chat'].map((item, idx) => (
          <a key={idx} href="#" className={`hover:text-[#FF9EAA] transition-colors relative py-1 ${idx === 2 ? 'text-[#FF9EAA]' : ''}`}>
            {item}
            {idx === 2 && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-[#FF9EAA] rounded-full"></span>}
          </a>
        ))}
      </div>

      {/* Icons */}
      <div className="flex items-center gap-4 text-gray-500">
        <button className="hover:bg-pink-50 p-2 rounded-full transition-all"><Search size={20} /></button>
        <button className="hover:bg-pink-50 p-2 rounded-full transition-all relative">
          <Bell size={20} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-400 rounded-full border-2 border-white"></span>
        </button>
        <div className="w-9 h-9 rounded-full bg-pink-200 overflow-hidden border-2 border-white shadow-sm cursor-pointer">
          <img src="https://i.pravatar.cc/150?u=me" alt="Me" className="w-full h-full object-cover" />
        </div>
      </div>
    </div>
  </nav>
);

// Component Bài viết (Post Card)
const PostCard = ({ post }: { post: any }) => {
  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likes);

  const toggleLike = () => {
    setLiked(!liked);
    setLikeCount(liked ? likeCount - 1 : likeCount + 1);
  };

  return (
    <div className="bg-white/60 backdrop-blur-sm border border-white/80 rounded-[24px] p-5 shadow-sm mb-5 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <img src={post.user.avatar} alt={post.user.name} className="w-10 h-10 rounded-full object-cover border border-white shadow-sm" />
          <div>
            <h3 className="font-bold text-gray-800 text-sm">{post.user.name}</h3>
            <span className="text-xs text-gray-400 font-medium">{post.time}</span>
          </div>
        </div>
        <button className="text-gray-400 hover:text-gray-600"><MoreHorizontal size={20} /></button>
      </div>

      {/* Content */}
      <div className="mb-4">
        <p className="text-gray-700 leading-relaxed whitespace-pre-line text-[15px]">{post.content}</p>
        {post.image && (
          <div className="mt-3 rounded-2xl overflow-hidden shadow-sm border border-white/50">
            <img src={post.image} alt="Post content" className="w-full h-64 object-cover hover:scale-105 transition-transform duration-500" />
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent mb-3"></div>

      {/* Actions */}
      <div className="flex items-center justify-between px-2">
        <button 
          onClick={toggleLike}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${liked ? 'text-[#FF9EAA]' : 'text-gray-500 hover:text-[#FF9EAA]'}`}
        >
          <Heart size={20} fill={liked ? "currentColor" : "none"} />
          {likeCount}
        </button>

        <button className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-400 transition-colors">
          <MessageCircle size={20} />
          {post.comments}
        </button>

        <button className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-green-400 transition-colors">
          <Send size={20} />
          Share
        </button>
      </div>
    </div>
  );
};

// --- 3. MAIN APP COMPONENT ---

export default function FeedApp() {
  return (
    <div className="relative min-h-screen w-full font-sans bg-[#FFF0F5]/30">
      
      <SakuraBackground />

      {/* Wrapper chính */}
      <div className="relative z-10 flex flex-col h-full">
        
        <Navbar />

        {/* Layout Grid: Left (Main) - Right (Sidebar) */}
        <div className="max-w-6xl mx-auto w-full px-4 grid grid-cols-1 md:grid-cols-12 gap-6 pb-10">
          
          {/* --- CỘT TRÁI (MAIN FEED) - Chiếm 8/12 --- */}
          <div className="md:col-span-8">
            
            {/* Search & Create Bar */}
            <div className="bg-white/60 backdrop-blur-md border border-white/80 rounded-[24px] p-2 mb-6 shadow-sm flex items-center gap-2">
              <div className="bg-white/50 flex-1 flex items-center gap-3 px-4 py-3 rounded-2xl border border-transparent focus-within:border-[#FF9EAA] focus-within:bg-white transition-all">
                <Search size={18} className="text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Tìm kiếm bài viết hoặc nhập suy nghĩ của bạn..." 
                  className="bg-transparent border-none outline-none text-gray-700 placeholder-gray-400 w-full text-sm font-medium"
                />
              </div>
              <button className="bg-[#FF9EAA] hover:bg-[#ff8fab] text-white p-3 rounded-2xl shadow-lg shadow-pink-200 transition-transform active:scale-95 flex items-center gap-2 font-bold px-5">
                <Plus size={20} />
                <span className="hidden sm:inline">Tạo bài viết</span>
              </button>
            </div>

            {/* Filter Tags */}
            <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2 scrollbar-hide">
              {TAGS.map((tag, idx) => (
                <button 
                  key={idx}
                  className="px-5 py-2 bg-white/40 hover:bg-white hover:text-[#FF9EAA] border border-white rounded-full text-gray-600 text-sm font-medium shadow-sm transition-all whitespace-nowrap"
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Posts List */}
            <div className="space-y-5">
              {MOCK_POSTS.map(post => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>

            {/* Loading more */}
            <div className="text-center mt-8 mb-4">
               <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF9EAA]"></div>
            </div>

          </div>

          {/* --- CỘT PHẢI (SIDEBAR) - Chiếm 4/12 --- */}
          <div className="hidden md:block md:col-span-4 space-y-6">
            
            {/* Box 1: Gợi ý tương tác */}
            <div className="bg-white/50 backdrop-blur-md border border-white/60 rounded-[32px] p-6 shadow-sm sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-gray-700 text-lg">Gợi ý tương tác</h3>
                <span className="text-[#FF9EAA] text-xs font-bold cursor-pointer hover:underline">Xem tất cả</span>
              </div>

              <div className="space-y-5">
                {SUGGESTED_USERS.map(user => (
                  <div key={user.id} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img src={user.avatar} alt={user.name} className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm" />
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-800 text-sm group-hover:text-[#FF9EAA] transition-colors cursor-pointer">{user.name}</h4>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <MapPin size={10} />
                          <span>{user.distance}</span>
                        </div>
                      </div>
                    </div>
                    <button className="bg-white hover:bg-pink-50 text-[#FF9EAA] p-2 rounded-xl border border-pink-100 shadow-sm transition-colors">
                      <MessageCircle size={18} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Mini Banner Ads / Promo */}
              <div className="mt-8 bg-gradient-to-br from-[#FF9EAA] to-[#FFB7C5] rounded-2xl p-5 text-white shadow-lg shadow-pink-200 relative overflow-hidden">
                <div className="relative z-10">
                  <h4 className="font-bold text-lg mb-1">Mùa hoa anh đào</h4>
                  <p className="text-white/90 text-xs mb-3">Tham gia event chụp ảnh ngay!</p>
                  <button className="bg-white text-[#FF9EAA] text-xs font-bold px-3 py-2 rounded-lg shadow-sm">Tham gia</button>
                </div>
                <div className="absolute -bottom-4 -right-4 opacity-30">
                   <svg width="80" height="80" viewBox="0 0 24 24" fill="currentColor">
                     <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
                   </svg>
                </div>
              </div>

            </div>

          </div>
        </div>
      </div>

      <style>{`
        @keyframes float {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          10% { opacity: 0.6; }
          100% { transform: translateY(110vh) rotate(360deg); opacity: 0; }
        }
        .animate-float {
          animation-name: float;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        /* Ẩn scrollbar nhưng vẫn scroll được */
        .scrollbar-hide::-webkit-scrollbar {
            display: none;
        }
        .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}