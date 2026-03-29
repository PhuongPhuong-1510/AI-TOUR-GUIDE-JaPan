// src/components/profile/DiaryComments.tsx

import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';
import { getComments, addComment } from '../../services/contentService';

interface DiaryCommentsProps {
  diaryId: string | number;
  currentUser: any;
  userAvatar: string;
  userName: string;
  onCommentAdded: () => void;
}

// 1. Dùng lại hàm timeAgo để hiển thị thời gian linh hoạt
const timeAgo = (timestamp: any) => {
  if (!timestamp) return "Vừa xong";
  const time = timestamp.seconds ? timestamp.seconds * 1000 : timestamp;
  const diff = Date.now() - time;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return `${Math.floor(days / 30)} tháng trước`;
};

const DiaryComments: React.FC<DiaryCommentsProps> = ({
  diaryId,
  currentUser,
  userAvatar,
  userName,
  onCommentAdded
}) => {
  const [comments, setComments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isSending, setIsSending] = useState(false);

  // 2. State quản lý trạng thái đang trả lời (Nested Comments)
  const [replyingTo, setReplyingTo] = useState<{ commentId: string; userName: string } | null>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  // ✅ Ref cho khung scroll comment (chỉ scroll trong khung này)
  const listRef = useRef<HTMLDivElement>(null);

  // ✅ Cờ: user đang ở gần đáy không? (để tránh kéo khi user đang đọc comment cũ)
  const [isNearBottom, setIsNearBottom] = useState(true);

  // Load comment
  useEffect(() => {
    let isMounted = true;
    const fetchComments = async () => {
      const data = await getComments(String(diaryId), 'diaries');
      if (isMounted) {
        setComments(data);
        setIsLoading(false);
      }
    };
    fetchComments();
    return () => { isMounted = false; };
  }, [diaryId]);

  // ✅ Theo dõi scroll trong KHUNG bình luận (không liên quan window)
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    const onScroll = () => {
      const distanceFromBottom = el.scrollHeight - (el.scrollTop + el.clientHeight);
      setIsNearBottom(distanceFromBottom <= 80); // <= 80px coi như ở đáy
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // ✅ Auto kéo xuống trong KHUNG bình luận (KHÔNG làm page nhảy)
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    // Chỉ auto-scroll nếu user đang ở gần đáy
    if (!isNearBottom) return;

    // Đợi render xong rồi scroll
    requestAnimationFrame(() => {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: 'smooth',
      });
    });
  }, [comments.length, isNearBottom]);

  // 3. Xử lý gửi Comment có hỗ trợ Parent ID
  const handleSend = async () => {
    if (!newComment.trim() || !currentUser) return;
    setIsSending(true);

    const finalContent = replyingTo && !newComment.startsWith(`@${replyingTo.userName}`)
      ? `@${replyingTo.userName} ${newComment}`
      : newComment;

    const parentId = replyingTo ? replyingTo.commentId : null;
    const tempId = Date.now().toString();

    const tempComment = {
      id: tempId,
      userId: currentUser.uid,
      userName: userName,
      userAvatar: userAvatar,
      content: finalContent,
      parentId: parentId,
      createdAt: { seconds: Date.now() / 1000 }
    };

    setComments(prev => [...prev, tempComment]);
    setNewComment('');
    setReplyingTo(null);

    try {
      const realId = await addComment(
        String(diaryId),
        'diaries',
        {
          uid: currentUser.uid,
          name: userName,
          avatar: userAvatar
        },
        finalContent,
        parentId
      );

      // Cập nhật ID thật để tránh lỗi bóng ma
      if (realId) {
        setComments(prev => prev.map(c => c.id === tempId ? { ...c, id: realId } : c));
      }

      onCommentAdded();
    } catch (error) {
      console.error("Lỗi gửi comment", error);
    } finally {
      setIsSending(false);
    }
  };

  // --- LỌC COMMENT GỐC ---
  const topLevelIds = comments.filter(c => !c.parentId).map(c => c.id);
  const topLevelComments = comments.filter(c => !c.parentId || !topLevelIds.includes(c.parentId));

  // --- COMPONENT RENDER TỪNG DÒNG COMMENT (Kiểu Facebook) ---
  const CommentRow = ({ cmt, isReply = false, parentIdToReply }: { cmt: any, isReply?: boolean, parentIdToReply: string }) => {
    // Xử lý tô màu tag @
    const formattedContent = cmt.content.split(/(@\S+)/g).map((part: string, i: number) =>
      part.startsWith('@')
        ? <span key={i} className="text-[#FF9EAA] font-bold cursor-pointer hover:underline">{part}</span>
        : <span key={i}>{part}</span>
    );

    return (
      <div className={`flex gap-2 items-start group ${isReply ? 'mt-2' : ''}`}>
        <img
          src={cmt.userAvatar || "https://i.pravatar.cc/150"}
          className={`${isReply ? 'w-6 h-6' : 'w-8 h-8'} rounded-full object-cover border border-gray-200 mt-1`}
          alt="avt"
        />
        <div className="flex-1">
          <div className="bg-gray-100 rounded-2xl px-3 py-2 inline-block">
            <span className="font-bold text-xs text-gray-900 block cursor-pointer hover:underline">{cmt.userName}</span>
            <span className="text-[13px] text-gray-800 leading-snug">{formattedContent}</span>
          </div>
          <div className="text-[10px] text-gray-500 mt-1 ml-2 flex gap-3">
            <span className="font-semibold cursor-pointer hover:underline">Thích</span>
            <span
              className="font-semibold cursor-pointer hover:text-gray-700"
              onClick={() => {
                setReplyingTo({ commentId: parentIdToReply, userName: cmt.userName });
                commentInputRef.current?.focus();
              }}
            >
              Trả lời
            </span>
            <span>{timeAgo(cmt.createdAt)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="px-4 pb-4 pt-2 bg-gray-50/50 border-t border-gray-100 animate-fadeIn rounded-b-xl">

      {/* Danh sách Comment */}
      <div
        ref={listRef}
        className="mb-4 max-h-[350px] overflow-y-auto custom-scrollbar pr-1"
      >
        {isLoading ? (
          <div className="text-center py-4 text-xs text-gray-400">Đang tải bình luận...</div>
        ) : comments.length === 0 ? (
          <div className="text-center py-4 text-xs text-gray-400">Chưa có bình luận nào. Hãy là người đầu tiên!</div>
        ) : (
          <div className="space-y-4">
            {topLevelComments.map((cmt) => {
              const replies = comments.filter(c => c.parentId === cmt.id);
              return (
                <div key={cmt.id}>
                  <CommentRow cmt={cmt} parentIdToReply={cmt.id} />
                  {replies.length > 0 && (
                    <div className="ml-10 mt-1">
                      {replies.map(reply => (
                        <CommentRow key={reply.id} cmt={reply} isReply={true} parentIdToReply={cmt.id} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ô nhập liệu */}
      <div className="flex flex-col gap-2">
        {replyingTo && (
          <div className="flex items-center gap-1 text-[12px] text-gray-500 mb-1.5 ml-12 transition-all">
            <span>
              Đang trả lời <span className="font-semibold text-gray-800">{replyingTo.userName}</span>
            </span>
            <span className="mx-1">•</span>
            <button onClick={() => setReplyingTo(null)} className="hover:underline cursor-pointer">
              Hủy
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <img src={userAvatar} className="w-8 h-8 rounded-full object-cover border border-gray-200 shadow-sm" alt="me" />
          <div className="flex-1 relative">
            <input
              ref={commentInputRef}
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Viết bình luận..."
              className="w-full bg-white border border-gray-200 shadow-sm rounded-full pl-4 pr-10 py-2.5 text-sm outline-none focus:border-[#FF9EAA] focus:ring-1 focus:ring-[#FF9EAA] transition-all"
              disabled={isSending}
            />
            <button
              onClick={handleSend}
              disabled={!newComment.trim() || isSending}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#FF9EAA] hover:text-[#ff758c] disabled:text-gray-300 transition-colors p-1.5 rounded-full hover:bg-pink-50"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};

export default DiaryComments;