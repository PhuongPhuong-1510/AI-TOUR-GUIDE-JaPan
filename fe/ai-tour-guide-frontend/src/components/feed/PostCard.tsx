import React from 'react';
import { Heart, MessageCircle, Share2, MoreHorizontal, MapPin } from 'lucide-react';

interface PostCardProps {
  post: any;
  currentUser: any;
  onClick: () => void;
  onLike: (postId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, currentUser, onClick, onLike }) => {
  // Xử lý thời gian (Basic logic)
  const timeAgo = post.createdAt?.seconds 
    ? new Date(post.createdAt.seconds * 1000).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) 
    : 'Vừa xong';

  const isLiked = post.likedBy?.includes(currentUser?.uid);

  return (
    <div 
      onClick={onClick}
      // --- WRAPPER: GLASSMORPHISM ---
      // bg-white/80: Nền trắng độ đục 80% (Dễ đọc chữ hơn 40% của container ngoài)
      // backdrop-blur-xl: Làm mờ hậu cảnh mạnh
      // rounded-[24px]: Bo góc lớn cho cảm giác hiện đại (iOS style)
      className="group relative bg-white/80 backdrop-blur-xl border border-white/60 rounded-[24px] p-5 shadow-sm hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-all duration-300 cursor-pointer"
    >
      {/* 1. HEADER */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Avatar: Ring trắng để tách biệt khỏi nền kính */}
          <div className="relative">
            <img 
              src={post.userAvatar || "https://i.pravatar.cc/150"} 
              alt="Avatar" 
              className="w-11 h-11 rounded-full object-cover ring-2 ring-white shadow-sm"
            />
          </div>
          
          <div className="flex flex-col">
            <h4 className="font-bold text-gray-800 text-[15px] leading-tight hover:underline cursor-pointer">
              {post.userName || "Người dùng ẩn danh"}
            </h4>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500 font-medium">
              <span>{timeAgo}</span>
              {post.location && (
                <>
                  <span className="w-0.5 h-0.5 rounded-full bg-gray-400"></span>
                  <span className="flex items-center gap-0.5 text-indigo-500">
                    <MapPin size={10} /> {post.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-black/5 rounded-full transition-colors">
          <MoreHorizontal size={20} />
        </button>
      </div>

      {/* 2. CONTENT TEXT */}
      <div className="mb-4">
        <p className="text-gray-700 text-[15px] leading-relaxed whitespace-pre-line">
           {post.content}
        </p>
      </div>

      {/* 3. MEDIA (IMAGE/VIDEO) */}
      {post.src && (
        <div className="w-full rounded-2xl overflow-hidden mb-4 border border-white/50 bg-gray-50 shadow-sm relative group/media">
          {post.type === 'video' ? (
            <video 
              src={post.src} 
              className="w-full h-auto max-h-[550px] object-contain mx-auto" 
              controls 
            />
          ) : (
            <img 
                src={post.src} 
                alt="Post content" 
                // w-full: Chiều rộng 100%
                // h-auto: Chiều cao tự động theo tỉ lệ
                // max-h-[550px]: Giới hạn chiều cao để không bị quá dài
                // object-cover: Cắt ảnh vừa khung
                className="w-full h-auto max-h-[550px] object-cover transition-transform duration-500 group-hover/media:scale-[1.01]" 
            />
          )}
        </div>
      )}

      {/* 4. FOOTER ACTIONS */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100/60">
        <div className="flex gap-1"> 
          
          {/* Nút Like */}
          <button 
            onClick={(e) => { e.stopPropagation(); onLike(post.id); }}
            className={`
              flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-200 group/btn
              ${isLiked ? "bg-red-50/80 text-red-500" : "hover:bg-gray-50/80 text-gray-500"}
            `}
          >
            <div className={`transition-transform duration-200 ${isLiked ? "scale-110" : "group-hover/btn:scale-110"}`}>
               <Heart size={20} className={isLiked ? "fill-current" : ""} />
            </div>
            <span className={`text-sm font-semibold ${isLiked ? 'text-red-500' : 'text-gray-500'}`}>
                {post.likes || 0}
            </span>
          </button>

          {/* Nút Comment */}
          <button 
            className="flex items-center gap-2 px-3 py-2 rounded-full hover:bg-blue-50/80 text-gray-500 hover:text-blue-500 transition-all duration-200 group/btn"
          >
            <MessageCircle size={20} className="group-hover/btn:scale-110 transition-transform" />
            <span className="text-sm font-semibold">
                {post.commentsCount || 0}
            </span>
          </button>
        </div>

        {/* Nút Share */}
        <button 
            onClick={(e) => { e.stopPropagation(); }}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100/50 rounded-full transition-colors"
        >
          <Share2 size={20} />
        </button>
      </div>
    </div>
  );
};

export default PostCard;