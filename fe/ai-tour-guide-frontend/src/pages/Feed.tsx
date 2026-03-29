// src/pages/FeedPage.tsx
import React, { useState, useEffect } from 'react';
import { 
  collection, query, orderBy, limit, getDocs, 
  doc, updateDoc, arrayUnion, arrayRemove, increment 
} from 'firebase/firestore'; 
import { db } from '../firebase'; 
import { useAuth } from '../context/AuthContext';
import { Search, Image as ImageIcon, Video, Smile, Bell, Plus } from 'lucide-react';

// COMPONENTS
import Navbar from '../components/profile/Navbar'; // <--- Lấy từ Profile
import PostCard from '../components/feed/PostCard'; 
import PostDetailModal from '../components/profile/PostDetailModal'; 
// import CreatePostModal from '../components/profile/CreatePostModal'; // Nếu cần

// --- COMPONENT: SKELETON LOADING (Chỉnh lại màu cho hợp nền kính) ---
const PostSkeleton = () => (
  <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-5 mb-5 shadow-sm border border-white/50 animate-pulse">
    <div className="flex items-center gap-4 mb-4">
      <div className="w-11 h-11 rounded-full bg-slate-200/80"></div>
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-slate-200/80 rounded w-1/3"></div>
        <div className="h-3 bg-slate-100/80 rounded w-1/4"></div>
      </div>
    </div>
    <div className="space-y-2 mb-4">
      <div className="h-4 bg-slate-100/80 rounded w-full"></div>
      <div className="h-4 bg-slate-100/80 rounded w-5/6"></div>
    </div>
    <div className="h-64 bg-slate-100/80 rounded-xl w-full"></div>
  </div>
);

export default function FeedPage() {
  const { currentUser } = useAuth();
  
  // --- STATE ---
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingPost, setViewingPost] = useState<any>(null); 
  // const [isCreateModalOpen, setIsCreateModalOpen] = useState(false); 

  // Logic kiểm tra modal mở để ẩn Navbar (Giống ProfilePage)
  const isAnyModalOpen = viewingPost !== null;

  // --- FETCH DATA ---
  useEffect(() => {
    const fetchFeed = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'posts'),
          orderBy('createdAt', 'desc'),
          limit(20) 
        );
        const snapshot = await getDocs(q);
        const fetchedPosts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPosts(fetchedPosts);
      } catch (error) {
        console.error("Lỗi tải bảng tin:", error);
      } finally {
        setTimeout(() => setLoading(false), 500);
      }
    };
    fetchFeed();
  }, []);

  // --- HANDLE LIKE ---
  const handleLikePost = async (postId: string) => {
    if (!currentUser) return;

    setPosts(prevPosts => prevPosts.map(post => {
      if (post.id === postId) {
        const isLiked = post.likedBy?.includes(currentUser.uid);
        return {
          ...post,
          likes: isLiked ? post.likes - 1 : post.likes + 1,
          likedBy: isLiked 
            ? post.likedBy.filter((id: string) => id !== currentUser.uid) 
            : [...(post.likedBy || []), currentUser.uid]
        };
      }
      return post;
    }));

    try {
      const postRef = doc(db, 'posts', postId);
      const postIndex = posts.findIndex(p => p.id === postId);
      const isLiked = posts[postIndex]?.likedBy?.includes(currentUser.uid);

      if (isLiked) {
        await updateDoc(postRef, { likes: increment(-1), likedBy: arrayRemove(currentUser.uid) });
      } else {
        await updateDoc(postRef, { likes: increment(1), likedBy: arrayUnion(currentUser.uid) });
      }
    } catch (error) {
      console.error("Lỗi like post:", error);
    }
  };

  return (
    <>
      {/* === MAIN CONTENT WRAPPER (Giống hệt ProfilePage) === */}
      <div className="w-full font-sans pb-32 animate-fadeIn mx-auto px-2 md:px-0">
        <div className="bg-white/40 backdrop-blur-2xl border border-white/60 shadow-[0_8px_32px_rgba(31,38,135,0.15)] rounded-[40px] p-6 md:p-10 relative overflow-hidden min-h-[90vh]">

          {/* Background Effects (Giữ nguyên từ Profile) */}
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-white/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute top-0 right-0 w-full h-1/2 bg-gradient-to-b from-white/30 to-transparent pointer-events-none"></div>

          {/* Navbar (Logic ẩn hiện giống Profile) */}
          {!isAnyModalOpen && <Navbar />}

          {/* === CONTENT RIÊNG CỦA FEED (Nằm trong lớp kính) === */}
          <div className="relative z-10 max-w-[700px] mx-auto mt-4">

            

            {/* 2. COMPOSER (Thanh đăng bài) */}
            <div className="bg-white/70 backdrop-blur-md rounded-3xl p-5 mb-8 shadow-sm border border-white/80 transition-all hover:shadow-md">
                <div className="flex gap-4 mb-4 items-center">
                  <div className="relative shrink-0">
                    <img 
                      src={currentUser?.photoURL || "https://i.pravatar.cc/150"} 
                      alt="Me"
                      className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                    />
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                  </div>
                  
                  <div 
                    // onClick={() => setIsCreateModalOpen(true)} 
                    className="flex-1 bg-gray-50/80 hover:bg-white border border-transparent hover:border-indigo-100 transition-all rounded-2xl px-5 py-3.5 cursor-pointer text-gray-500 hover:text-gray-700 text-sm font-medium flex items-center justify-between"
                  >
                      <span>Hôm nay bạn thế nào, {currentUser?.displayName?.split(' ')[0] || "bạn"}?</span>
                      <Plus size={18} className="text-gray-400" />
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-2 border-t border-gray-100/50 px-1">
                  <button className="flex items-center gap-2 text-gray-600 hover:bg-green-50/80 hover:text-green-600 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                      <ImageIcon size={20} className="text-green-500" /> 
                      <span className="hidden sm:inline">Ảnh/Video</span>
                  </button>
                  <button className="flex items-center gap-2 text-gray-600 hover:bg-pink-50/80 hover:text-pink-600 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                      <Video size={20} className="text-pink-500" /> 
                      <span>Live</span>
                  </button>
                  <button className="flex items-center gap-2 text-gray-600 hover:bg-yellow-50/80 hover:text-yellow-600 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                      <Smile size={20} className="text-yellow-500" /> 
                      <span>Cảm xúc</span>
                  </button>
                </div>
            </div>

            {/* 3. FEED LIST */}
            {loading ? (
              <div className="space-y-6">
                <PostSkeleton />
                <PostSkeleton />
                <PostSkeleton />
              </div>
            ) : posts.length > 0 ? (
              <div className="animate-fadeIn space-y-6">
                {posts.map(post => (
                  <div key={post.id} className="transform transition-all duration-300 hover:-translate-y-1">
                     {/* Bọc PostCard hoặc đảm bảo PostCard có style nền trong suốt tương ứng */}
                     <PostCard 
                       post={post} 
                       currentUser={currentUser} 
                       onClick={() => setViewingPost(post)} 
                       onLike={handleLikePost} 
                     />
                  </div>
                ))}
                
                <div className="flex flex-col items-center justify-center py-10 gap-3">
                  <div className="w-12 h-1 bg-gray-300/50 rounded-full"></div>
                  <p className="text-gray-500 text-sm font-medium">Bạn đã xem hết tin mới</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center px-6 bg-white/40 backdrop-blur-sm rounded-3xl border border-white/50">
                  <div className="w-24 h-24 bg-indigo-50/80 rounded-full flex items-center justify-center mb-6 text-indigo-300 shadow-inner">
                    <ImageIcon size={40} />
                  </div>
                  <h3 className="text-gray-800 font-bold text-lg mb-2">Chưa có bài viết nào</h3>
                  <p className="text-gray-500 text-sm max-w-xs leading-relaxed">
                    Bảng tin của bạn đang trống. Hãy kết nối với bạn bè hoặc chia sẻ khoảnh khắc đầu tiên nhé!
                  </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- MODAL CHI TIẾT --- */}
      {viewingPost && (
        <PostDetailModal
          post={viewingPost}
          user={currentUser}
          userData={null}
          onClose={() => setViewingPost(null)}
          onNext={() => {}} 
          onPrev={() => {}}
          hasNext={false}
          hasPrev={false}
          readOnly={currentUser?.uid !== viewingPost.userId} 
          onUpdatePost={async () => {}} 
          onDelete={async () => {}} 
        />
      )}
    </>
  );
}