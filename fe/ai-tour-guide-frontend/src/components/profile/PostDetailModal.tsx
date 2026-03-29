import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { createPortal } from "react-dom";
import { X, Heart, MessageCircle, MapPin, Globe, Users, Lock, ChevronUp, ChevronDown, MoreHorizontal, Bookmark, Share2, Music, Trash2, VolumeX, Volume2,Download } from 'lucide-react';
import { getComments, addComment, toggleLikePost } from '../../services/contentService';
import { UserProfileData } from '../../services/userService';
import { handleShareContent } from '../../utils/shareUtils';
import { useAuth } from '../../context/AuthContext'; // Thay đổi đường dẫn cho đúng với cấu trúc thư mục của bạn
interface PostDetailModalProps {
  post: any;
  user: any;
  userData: UserProfileData | null;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
  onUpdatePost: (postId: string, updates: { likes?: number; commentsCount?: number; likedBy?: string[] }) => void;
  onDelete: () => void;
  readOnly?: boolean;
}

// --- HÀM TÍNH THỜI GIAN (TIME AGO) ---
const timeAgo = (timestamp: any) => {
  if (!timestamp) return "Vừa xong";

  try {
    // Chuyển đổi timestamp Firebase hoặc Date string/number sang Miliseconds
    const time = timestamp.seconds ? timestamp.seconds * 1000 : new Date(timestamp).getTime();

    if (isNaN(time)) return "Vừa xong";

    const diff = Date.now() - time;
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return "Vừa xong";
    if (minutes < 60) return `${minutes} phút trước`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;

    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} ngày trước`;

    return `${Math.floor(days / 30)} tháng trước`;
  } catch (e) {
    return "Vừa xong";
  }
};

const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post, user, userData, onClose, onNext, onPrev, hasNext, hasPrev, onUpdatePost, onDelete, readOnly
}) => {
  console.log("Dữ liệu bài viết hiện tại:", post);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');

  // STATE ĐỂ LƯU TRẠNG THÁI ĐANG TRẢ LỜI AI
  const [replyingTo, setReplyingTo] = useState<{ commentId: string; userName: string } | null>(null);

  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);

  const commentInputRef = useRef<HTMLInputElement>(null);
  const commentsListRef = useRef<HTMLDivElement>(null);

  // REFS CHO AUDIO/VIDEO
  const videoRef = useRef<HTMLVideoElement>(null);
  const bgAudioRef = useRef<HTMLAudioElement>(null);

  const [isMuted, setIsMuted] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);

  // --- LOGIC USER & DATA ---
  const { userProfile } = useAuth(); // Lấy userProfile từ Context mới sửa ở trên
  const [showMenu, setShowMenu] = useState(false);
  const viewerInfo = {
    uid: user?.uid,
    // Luôn lấy từ profile của người đang dùng máy
    name: userProfile?.fullName || "Người dùng",
    avatar: userProfile?.photoURL || "https://i.pravatar.cc/150"
  };
  const authorAvatar = post.userAvatar || (post.userId === user?.uid ? viewerInfo.avatar : "https://i.pravatar.cc/150");
  const authorName = post.userName || (post.userId === user?.uid ? viewerInfo.name : "Người dùng");
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  useLayoutEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = originalStyle; };
  }, []);

  // --- ĐỒNG BỘ BẬT/TẮT TIẾNG ---
  const unmuteAndPlay = async () => {
    try {
      setHasInteracted(true);
      setIsMuted(false);

      if (videoRef.current) {
        videoRef.current.muted = false;
        videoRef.current.volume = 1;
        await videoRef.current.play();
      }
      if (bgAudioRef.current) {
        bgAudioRef.current.muted = false;
        bgAudioRef.current.volume = 1;
        await bgAudioRef.current.play();
      }
    } catch (e) {
      console.log("Autoplay blocked:", e);
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
    if (bgAudioRef.current) bgAudioRef.current.muted = next;
  };

  // --- LOAD DATA & CHECK LIKE ---
  useEffect(() => {
    if (post?.id) {
      setComments([]);
      setIsCaptionExpanded(false);
      setReplyingTo(null); // Reset trạng thái reply khi qua bài khác

      getComments(post.id, 'posts').then(data => {
        setComments(data);
        setTimeout(() => {
          if (commentsListRef.current) {
            commentsListRef.current.scrollTop = commentsListRef.current.scrollHeight;
          }
        }, 100);
      });

      const checkLike = post.likedBy?.includes(user?.uid);
      setIsLiked(checkLike);
      setLikesCount(post.likes || 0);

      if (bgAudioRef.current) {
        bgAudioRef.current.play().catch(e => console.log("Bg audio block:", e));
      }
    }
  }, [post.id, user?.uid]);
  // Hàm xử lý Hashtag động (Hỗ trợ cả tiếng Việt có dấu)
  const formatTextWithHashtags = (text?: string) => {
    if (!text) return "";
    // Tách chuỗi ra dựa trên hashtag (Bao gồm dấu #, chữ cái, số, dấu _ và tiếng Việt)
    const parts = text.split(/(#[a-zA-Z0-9_À-ỹ]+)/g);

    return parts.map((part, index) => {
      if (part.startsWith('#')) {
        return (
          <span key={index} className="text-[#FF9EAA] font-semibold hover:underline cursor-pointer">
            {part}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  // --- KEYBOARD ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown' && hasNext) onNext();
      if (e.key === 'ArrowUp' && hasPrev) onPrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onNext, onPrev, hasNext, hasPrev]);

  // --- ACTIONS (COMMENT & LIKE) ---
  const handleSendComment = async () => {
    if (!newComment.trim() || !user) return;

    const finalContent = replyingTo && !newComment.startsWith(`@${replyingTo.userName}`)
      ? `@${replyingTo.userName} ${newComment}`
      : newComment;

    const parentId = replyingTo ? replyingTo.commentId : null;

    // TẠO BIẾN ID TẠM
    const tempId = Date.now().toString();

    const tempComment = {
      id: tempId, // Gán ID tạm vào đây
      userName: viewerInfo.name,
      userAvatar: viewerInfo.avatar,
      content: finalContent,
      parentId: parentId,
      createdAt: { seconds: Date.now() / 1000 }
    };

    setComments(prev => [...prev, tempComment]);
    setNewComment('');
    setReplyingTo(null);
    setTimeout(() => {
      if (commentsListRef.current) {
        commentsListRef.current.scrollTo({ top: commentsListRef.current.scrollHeight, behavior: 'smooth' });
      }
    }, 100);

    onUpdatePost(post.id, { commentsCount: comments.length + 1 });

    // GỌI API VÀ HỨNG LẤY CÁI ID THẬT
    const realId = await addComment(post.id, 'posts', { uid: viewerInfo.uid, name: viewerInfo.name, avatar: viewerInfo.avatar }, finalContent, parentId);

    // THAY THẾ ID TẠM BẰNG ID THẬT TRÊN GIAO DIỆN
    if (realId) {
      setComments(prev => prev.map(c => c.id === tempId ? { ...c, id: realId } : c));
    }
  };

  const handleDownload = async () => {
    console.log("🚀 Lệnh tải xuống đã được kích hoạt!"); // <--- Thêm dòng này
    try {
      const response = await fetch(post.src);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Đặt tên file (ví dụ: post_123.jpg)
      const fileExtension = post.type === 'video' ? 'mp4' : 'jpg';
      link.download = `sakura_post_${post.id}.${fileExtension}`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Lỗi khi tải xuống:", error);
      alert("Không thể tải file lúc này. Hãy thử lại sau!");
    }
  };

  const handleLike = async () => {
    const newStatus = !isLiked;
    const currentLikes = post.likes || 0;
    const newLikesCount = newStatus ? currentLikes + 1 : Math.max(0, currentLikes - 1);

    let newLikedBy = [...(post.likedBy || [])];
    if (newStatus) {
      if (!newLikedBy.includes(user.uid)) newLikedBy.push(user.uid);
    } else {
      newLikedBy = newLikedBy.filter(id => id !== user.uid);
    }

    setIsLiked(newStatus);
    setLikesCount(newLikesCount);

    onUpdatePost(post.id, { likes: newLikesCount, likedBy: newLikedBy });
    await toggleLikePost(post.id, user.uid, !newStatus);
  };

  if (!post) return null;
  const isOwner = user?.uid === post.userId;
  const hasAudio = post.type === 'video' || !!post.audio;

  // --- LỌC COMMENT GỐC ---
  const topLevelIds = comments.filter(c => !c.parentId).map(c => c.id);
  const topLevelComments = comments.filter(c => !c.parentId || !topLevelIds.includes(c.parentId));
  // --- COMPONENT RENDER TỪNG DÒNG COMMENT ---
  const CommentRow = ({ cmt, isReply = false, parentIdToReply }: { cmt: any, isReply?: boolean, parentIdToReply: string }) => {
    // Tô màu hồng cho chữ @Tên
    const formattedContent = cmt.content.split(/(@\S+)/g).map((part: string, i: number) =>
      part.startsWith('@') ? (
        <span key={i} className="text-[#FF9EAA] font-bold cursor-pointer hover:underline">
          {part}
        </span>
      ) : (
        <span key={i}>{part}</span>
      )
    );

    return (
      <div className={`flex gap-3 group mb-4 items-start ${isReply ? 'mt-3' : ''}`}>
        <div className={`rounded-full bg-gray-200 shrink-0 overflow-hidden cursor-pointer mt-0.5 ${isReply ? 'w-6 h-6' : 'w-8 h-8'}`}>
          <img src={cmt.userAvatar || "https://i.pravatar.cc/150"} className="w-full h-full object-cover" alt="avatar" />
        </div>
        <div className="flex-1">
          <div className={`text-[13px] ${isReply ? 'text-[12px]' : ''}`}>
            <span className="font-bold text-gray-900 mr-2 cursor-pointer hover:underline">{cmt.userName}</span>
            <span className="text-gray-800 leading-snug">{formattedContent}</span>
          </div>
          <div className="flex gap-4 mt-1.5 text-gray-400">
            <span className="text-[11px]">{timeAgo(cmt.createdAt)}</span>

            {/* NÚT TRẢ LỜI */}
            <span
              className="text-[11px] font-semibold cursor-pointer hover:text-gray-600"
              onClick={() => {
                // SỬA Ở ĐÂY: Xóa dấu cách trong tên để tạo Tag chuẩn
                const tagId = cmt.userName.replace(/\s+/g, '');
                setReplyingTo({ commentId: parentIdToReply, userName: tagId });
                setNewComment(`@${tagId} `);
                commentInputRef.current?.focus();
              }}
            >
              Trả lời
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center animate-fadeIn">
      <div className="absolute inset-0 z-0" onClick={onClose}></div>

      {/* NÚT ĐÓNG */}
      <button onClick={onClose} className="absolute top-4 left-4 lg:left-8 z-50 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all">
        <X size={24} strokeWidth={2.5} />
      </button>

      {/* ĐIỀU HƯỚNG BÀI VIẾT (NEXT/PREV) */}
      <div className="hidden lg:flex flex-col gap-4 absolute right-6 top-1/2 -translate-y-1/2 z-50 pointer-events-auto">
        <button onClick={onPrev} disabled={!hasPrev} className={`p-3 rounded-full bg-gray-800/80 text-white transition-all ${hasPrev ? 'hover:bg-gray-700 hover:scale-110' : 'opacity-30 cursor-not-allowed'}`}><ChevronUp size={24} /></button>
        <button onClick={onNext} disabled={!hasNext} className={`p-3 rounded-full bg-gray-800/80 text-white transition-all ${hasNext ? 'hover:bg-gray-700 hover:scale-110' : 'opacity-30 cursor-not-allowed'}`}><ChevronDown size={24} /></button>
      </div>

      <div className="flex flex-col lg:flex-row w-full h-full lg:h-[90vh] lg:max-w-[1100px] bg-black rounded-none lg:rounded-lg overflow-y-auto lg:overflow-hidden shadow-2xl z-10">
        {/* === LEFT: TRÌNH PHÁT MEDIA === */}
        <div className="flex-none lg:flex-1 bg-black relative flex items-center justify-center h-[40vh] lg:h-full group cursor-pointer" onClick={() => {
          if (!hasInteracted && hasAudio) unmuteAndPlay();
        }}
        >
          {/* AUDIO ẨN */}
          {post.audio && (
            <audio
              ref={bgAudioRef}
              src={post.audio.url}
              autoPlay
              loop
              muted={isMuted}
              className="hidden"
            />
          )}

          {/* MEDIA (VIDEO HOẶC ẢNH) */}
          {post.type === 'video' ? (
            <div className="w-full h-full relative">
              <video
                ref={videoRef}
                src={post.src}
                className="w-full h-full object-contain"
                autoPlay
                loop
                muted={isMuted}
                playsInline
                controls={false}
                preload="metadata"
              />
            </div>
          ) : (
            <img src={post.src} className="w-full h-full object-contain" alt="post content" />
          )}

          {/* NÚT LOA */}
          {hasAudio && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!hasInteracted) unmuteAndPlay();
                else toggleMute();
              }}
              className="absolute top-4 right-4 z-20 p-2 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full text-white transition-all"
              title={isMuted ? "Bật tiếng" : "Tắt tiếng"}
            >
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          )}

          {/* CAPTION OVERLAY */}
          <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent text-white pointer-events-none">
            <div className="pointer-events-auto">

              {/* CHỈ HIỂN THỊ CAPTION */}
              <div className="text-[15px] leading-relaxed drop-shadow-md text-gray-100">
                <span className={!isCaptionExpanded ? 'line-clamp-2' : ''}>
                  {formatTextWithHashtags(post.content)}
                </span>

                {post.content && post.content.length > 100 && (
                  <button
                    onClick={() => setIsCaptionExpanded(!isCaptionExpanded)}
                    className="font-bold ml-1 hover:underline text-white"
                  >
                    {isCaptionExpanded ? 'Ẩn bớt' : 'Thêm'}
                  </button>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* === RIGHT: BÌNH LUẬN & INFO === */}
        <div className="flex flex-col w-full lg:w-[400px] lg:flex-shrink-0 bg-white flex-1 border-l border-gray-100 relative overflow-hidden">
          {/* THÔNG TIN NGƯỜI ĐĂNG */}
          <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-white flex-shrink-0 z-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-200 border border-gray-100 overflow-hidden cursor-pointer">
                <img src={authorAvatar} alt="avt" className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[15px] text-gray-900 leading-tight">{authorName}</span>
                  {/* 🌟 ICON QUYỀN RIÊNG TƯ ĐÃ SỬA LỖI */}
                  <div className="flex items-center text-gray-400">
                    {post.privacy === 'private' ? <Lock size={12} className="text-amber-500" /> : post.privacy === 'friends' ? <Users size={12} className="text-blue-500" /> : <Globe size={12} />}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-0.5">
                    <span>{timeAgo(post.createdAt)}</span>
                    {post.location && (
                      <>
                        <span>•</span>
                        <div className="flex items-center gap-0.5 text-[#FF9EAA]">
                          <MapPin size={10} strokeWidth={2.5} />
                          <span className="font-bold truncate max-w-[120px]">{post.location}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>


                {/* HIỂN THỊ ĐỊA CHỈ NẾU CÓ */}
                {post.location ? (
                  <div className="flex items-center gap-0.5 text-[#FF9EAA] mt-0.5">
                    <MapPin size={10} strokeWidth={2.5} />
                    <span className="text-[10px] font-bold truncate max-w-[180px]">{post.location}</span>
                  </div>
                ) : (
                  <span className="text-[11px] text-gray-500">Người sáng tạo</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isOwner && !readOnly && (
                <button
                  onClick={onDelete}
                  className="p-2 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                  title="Xóa bài viết"
                >
                  <Trash2 size={20} />
                </button>
              )}

              <div className="relative">
    <button 
        onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            // Tính toán vị trí để hiện menu ngay dưới nút bấm
            setMenuPosition({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX - 150 });
            setShowMenu(!showMenu);
        }}
        className="p-2 text-gray-400 hover:bg-gray-100 rounded-full transition-colors"
    >
        <MoreHorizontal size={22} />
    </button>

    {/* SỬ DỤNG PORTAL ĐỂ MENU KHÔNG BỊ CHẶN */}
    {showMenu && createPortal(
        <>
            {/* Lớp phủ đóng menu */}
            <div 
                className="fixed inset-0 z-[9998]" 
                onClick={() => setShowMenu(false)}
            />
            
            {/* Nội dung Menu */}
            <div 
                style={{ 
                    position: 'absolute', 
                    top: menuPosition.top + 8, 
                    left: menuPosition.left,
                    zIndex: 9999 
                }}
                className="w-48 bg-white border border-gray-100 shadow-2xl rounded-2xl overflow-hidden py-1 animate-fadeIn"
            >
                <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        console.log("🚀 Lệnh tải xuống đã được kích hoạt!");
                        handleDownload();
                        setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-pink-50 hover:text-[#FF9EAA] transition-all"
                >
                    <Download size={18} />
                    Tải xuống {post.type === 'video' ? 'Video' : 'Ảnh'}
                </button>
            </div>
        </>,
        document.body // Gắn thẳng vào body để thoát khỏi mọi lớp chặn
    )}
</div>
            </div>
          </div>

          {/* DANH SÁCH BÌNH LUẬN (HIỂN THỊ DẠNG NHÁNH CÂY) */}
          <div
            ref={commentsListRef}
            className="flex-1 overflow-y-auto min-h-0 bg-[#F8F8F8] scrollbar-thin scrollbar-thumb-gray-300">
            <div className="p-4 pb-2">
              <div className="text-xs font-bold text-gray-500 mb-4">Bình luận ({comments.length})</div>

              {comments.length === 0 && (
                <div className="text-center text-gray-400 text-sm mt-10">Chưa có bình luận nào.</div>
              )}

              {/* LẶP QUA CÁC BÌNH LUẬN GỐC */}
              {topLevelComments.map((cmt) => {
                // Tìm tất cả comment con tương ứng
                const replies = comments.filter(c => c.parentId === cmt.id);

                return (
                  <div key={cmt.id} className="mb-4">
                    {/* DÒNG COMMENT GỐC */}
                    <CommentRow cmt={cmt} parentIdToReply={cmt.id} />

                    {/* DÒNG COMMENT CON (LÙI LỀ) */}
                    {replies.length > 0 && (
                      <div className="ml-[44px] mt-1 pl-3 border-l-2 border-gray-200">
                        {replies.map(reply => (
                          <CommentRow key={reply.id} cmt={reply} isReply={true} parentIdToReply={cmt.id} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* THANH CÔNG CỤ TƯƠNG TÁC */}
          <div className="border-t border-gray-200 bg-white p-4 flex-shrink-0 z-20">
            <div className="flex items-center justify-between mb-4 px-1">
              <div className="flex gap-5">
                <div className="flex items-center gap-1.5 cursor-pointer group" onClick={handleLike}>
                  <div className={`p-1.5 rounded-full bg-gray-100 group-hover:bg-gray-200 transition-colors ${isLiked ? 'text-[#FE2C55] bg-red-50' : 'text-gray-900'}`}>
                    <Heart size={22} fill={isLiked ? "currentColor" : "none"} strokeWidth={2} />
                  </div>
                  <span className="font-bold text-sm text-gray-700">{likesCount}</span>
                </div>
                <div className="flex items-center gap-1.5 cursor-pointer group" onClick={() => commentInputRef.current?.focus()}>
                  <div className="p-1.5 rounded-full bg-gray-100 group-hover:bg-gray-200 transition-colors text-gray-900">
                    <MessageCircle size={22} strokeWidth={2} />
                  </div>
                  <span className="font-bold text-sm text-gray-700">{comments.length}</span>
                </div>
                <div className="flex items-center gap-1.5 cursor-pointer group">
                  <div className="p-1.5 rounded-full bg-gray-100 group-hover:bg-gray-200 transition-colors text-gray-900">
                    <Bookmark size={22} strokeWidth={2} />
                  </div>
                  <span className="font-bold text-sm text-gray-700">Lưu</span>
                </div>
              </div>
              <div
                onClick={() => {
                  try {
                    const origin = window.location.origin;

                    // Logic: Nếu khách xem thì lấy đường dẫn hiện tại (/user/abc). Nếu chủ xem thì ép về đường dẫn public (/user/uid)
                    const path = readOnly
                      ? window.location.pathname
                      : `/user/${user?.uid || ''}`;

                    // Tạo link an toàn có chứa param của bài viết
                    const finalShareUrl = new URL(`${path}?ptab=post&postId=${post.id}`, origin).toString();

                    handleShareContent(
                      "Bài viết của " + authorName,
                      post.content,
                      finalShareUrl
                    );
                  } catch (error) {
                    console.error("Lỗi tạo link share:", error);
                  }
                }}
                className="cursor-pointer hover:bg-gray-100 p-1.5 rounded-full transition-colors"
              >
                <Share2 size={22} strokeWidth={1.5} />
              </div>
            </div>

            {/* KHUNG NHẬP BÌNH LUẬN (CÓ THANH THÔNG BÁO ĐANG TRẢ LỜI) */}

            <div className="flex flex-col gap-2 bg-gray-100 rounded-lg p-2 border border-transparent focus-within:border-gray-300 transition-all">

              {/* BÁO ĐANG TRẢ LỜI AI */}
              {replyingTo && (
                <div className="flex items-center justify-between text-xs text-gray-500 bg-gray-200/50 px-2 py-1.5 rounded-md mb-1">
                  <span>Đang trả lời <span className="font-bold text-gray-700">@{replyingTo.userName}</span></span>
                  <button onClick={() => { setReplyingTo(null); setNewComment(''); }} className="hover:text-gray-800">
                    <X size={14} />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 px-1">
                <input
                  ref={commentInputRef}
                  type="text"
                  placeholder="Thêm bình luận..."
                  className="flex-1 text-sm outline-none bg-transparent placeholder-gray-500 text-gray-900"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendComment()}
                />
                <button
                  onClick={handleSendComment}
                  disabled={!newComment.trim()}
                  className={`text-sm font-bold px-2 transition-colors ${!newComment.trim() ? 'text-gray-400' : 'text-[#FE2C55]'}`}
                >
                  Đăng
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default PostDetailModal;