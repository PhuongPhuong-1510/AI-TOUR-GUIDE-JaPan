// src/pages/PublicProfile.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { onSnapshot,collection, query, where, getDocs, orderBy, doc, getDoc, setDoc, deleteDoc, increment, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { getOrCreateChat } from '../../services/chatService';
import { toggleLike, toggleLikePost,toggleFollow} from '../../services/contentService';
// COMPONENTS
import Navbar from '../profile/Navbar';
import ProfileHeader from '../profile/ProfileHeader';
import ProfileContentTabs from '../profile/ProfileContentTabs';
import PostDetailModal from '../profile/PostDetailModal';
import StoryViewerModal from '../profile/StoryViewerModal';
import { Home, Users, MessageCircle, Grid, User as UserIcon } from 'lucide-react';

// --- 1. SAKURA BACKGROUND ---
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

// --- 2. BOTTOM NAV GIẢ LẬP ---
const BottomNavPlaceholder = ({ navigate }: { navigate: any }) => (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 w-full px-4 max-w-md md:max-w-lg">
        <div className="bg-white/80 backdrop-blur-2xl border border-white/50 shadow-2xl shadow-pink-100/50 rounded-[32px] px-6 py-4 flex justify-between items-center">
            <button onClick={() => navigate('/')} className="group flex flex-col items-center gap-1 text-gray-400 hover:text-gray-600"><Home size={26} strokeWidth={2} /></button>
            <button onClick={() => navigate('/')} className="group flex flex-col items-center gap-1 text-gray-400 hover:text-gray-600"><Users size={26} strokeWidth={2} /></button>
            <button onClick={() => navigate('/')} className="flex flex-col items-center justify-center -mt-12 w-16 h-16 rounded-full shadow-lg shadow-pink-200 border-[5px] border-[#FFF5F7] bg-white text-[#FF9EAA]">
                <Grid size={28} strokeWidth={2.5} />
            </button>
            <button onClick={() => navigate('/')} className="group flex flex-col items-center gap-1 text-gray-400 hover:text-gray-600"><MessageCircle size={26} strokeWidth={2} /></button>
            <button className="group flex flex-col items-center gap-1 text-[#FF9EAA]"><UserIcon size={26} strokeWidth={2.5} /></button>
        </div>
    </div>
);

export default function PublicProfile() {
    const { userId } = useParams();
    // 🌟 Lấy cả currentUser và userProfile (chứa list follow của bạn)
    const { currentUser, userProfile } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        // Đá thẳng về trang cá nhân gốc nếu tự xem chính mình
        if (currentUser?.uid && userId && currentUser.uid === userId) {
            navigate('/social?tab=profile', { replace: true }); 
        }
    }, [currentUser, userId, navigate]);

    // --- STATE GỐC (Chưa lọc) ---
    const [userData, setUserData] = useState<any>(null);
    const [rawPosts, setRawPosts] = useState<any[]>([]); 
    const [rawDiaries, setRawDiaries] = useState<any[]>([]); 
    const [highlights, setHighlights] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // --- ĐỒNG BỘ URL STATE ---
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = (searchParams.get('ptab') as 'post' | 'diary') || 'post';

    const handleTabChange = (newTab: 'post' | 'diary') => {
        searchParams.set('ptab', newTab);
        setSearchParams(searchParams);
    };

    // --- MODAL STATE ---
    const [viewingPostIndex, setViewingPostIndex] = useState<number | null>(null);
    const [viewingHighlight, setViewingHighlight] = useState<any>(null);

    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);

    // --- FETCH DATA ---
   useEffect(() => {
    if (!userId) return;
    setLoading(true);

    const unsubUser = onSnapshot(doc(db, 'users', userId), (snapshot) => {
        if (snapshot.exists()) setUserData(snapshot.data());
        setLoading(false);
    });

    // Chỉ lắng nghe 10-15 bài mới nhất để máy không bị quá tải dữ liệu real-time
    const qPosts = query(collection(db, 'posts'), where('userId', '==', userId), orderBy('createdAt', 'desc')); // Bạn có thể thêm limit(15) vào đây
    const unsubPosts = onSnapshot(qPosts, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRawPosts(data);
    });

    const qDiaries = query(collection(db, 'diaries'), where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const unsubDiaries = onSnapshot(qDiaries, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRawDiaries(data);
    });

    return () => { unsubUser(); unsubPosts(); unsubDiaries(); };
}, [userId]);
    
    // ==========================================
    // 🌟 BỘ LỌC QUYỀN RIÊNG TƯ (DÙNG USEMEMO) + DEBUG
    // ==========================================
    const { visiblePosts, visibleDiaries } = useMemo(() => {
    if (!userData || !userId) return { visiblePosts: [], visibleDiaries: [] };

    const myUid = currentUser?.uid;
    const isOwner = myUid === userId;
    
    const myFollowings = userProfile?.followingIds || [];
    const theirFollowers = userData?.followerIds || [];

    const isFriend = myUid ? (myFollowings.includes(userId) && theirFollowers.includes(myUid)) : false;

    const filterItems = (items: any[]) => {
        if (isOwner) return items; 
        return items.filter(item => {
            const privacy = item.privacy || 'public';
            if (privacy === 'private') return false; 
            if (privacy === 'friends') return isFriend; 
            return true; 
        });
    };

    return {
        visiblePosts: filterItems(rawPosts),
        visibleDiaries: filterItems(rawDiaries)
    };
}, [rawPosts, rawDiaries, currentUser?.uid, userProfile?.followingIds, userData?.followerIds, userId]);
    const postIdFromUrl = searchParams.get('postId');
    useEffect(() => {
        if (postIdFromUrl && visiblePosts.length > 0) {
            const index = visiblePosts.findIndex(p => String(p.id) === postIdFromUrl);
            if (index !== -1 && viewingPostIndex !== index) {
                setViewingPostIndex(index);
            }
        }
    }, [postIdFromUrl, visiblePosts]);

    // --- KIỂM TRA TRẠNG THÁI FOLLOW INIT ---
    useEffect(() => {
        const checkFollowStatus = async () => {
            if (!currentUser || !userId) return;
            try {
                const followDoc = await getDoc(doc(db, 'users', currentUser.uid, 'following', userId));
                setIsFollowing(followDoc.exists());
            } catch (error) {
                console.error("Lỗi:", error);
            }
        };
        checkFollowStatus();
    }, [currentUser, userId]);

    // --- XỬ LÝ CHAT ---
    const handleMessageClick = async () => {
        if (!currentUser || !userId) return;
        try {
            const chatId = await getOrCreateChat(currentUser.uid, userId);
            navigate('/chat', { state: { activeChatId: chatId } });
        } catch (error) {
            console.error("Lỗi tạo chat:", error);
        }
    };

    // --- XỬ LÝ FOLLOW/UNFOLLOW ---
    const handleFollowToggle = async () => {
        if (!currentUser || !userId || followLoading) return;
        setFollowLoading(true);

        const previousState = isFollowing;
        const currentUserId = currentUser.uid;

        // 1. Phản hồi UI ngay lập tức cho người dùng
        setIsFollowing(!previousState);

        try {
            // 2. Gọi service cập nhật Database (Dùng hàm xịn từ contentService)
            const success = await toggleFollow(currentUserId, userId, previousState);

            if (success) {
                // 3. Cập nhật mảng FOLLOWER của CHỦ NHÀ cục bộ
                // Việc này giúp useMemo nhận diện "Bạn bè" và hiện bài viết ngay lập tức
                setUserData((prev: any) => {
                    if (!prev) return prev;
                    const prevFollowers = prev.followerIds || [];
                    
                    const newFollowers = previousState 
                        ? prevFollowers.filter((id: string) => id !== currentUserId) 
                        : [...prevFollowers, currentUserId];

                    return { 
                        ...prev, 
                        followerIds: newFollowers, // 🌟 Cập nhật đúng mảng người theo dõi
                        stats: { ...prev.stats, followers: newFollowers.length } 
                    };
                });
            } else {
                // Nếu lỗi database, trả lại trạng thái nút ban đầu
                setIsFollowing(previousState);
            }
        } catch (error) {
            console.error("Lỗi follow:", error);
            setIsFollowing(previousState);
            alert("Có lỗi xảy ra khi thực hiện thao tác này!");
        } finally {
            setFollowLoading(false);
        }
    };

    // --- HÀM MỞ/ĐÓNG POST CHUẨN URL ---
    const openPostDetail = (index: number) => {
        const post = visiblePosts[index]; // Lấy từ mảng đã lọc
        if (!post) return;
        searchParams.set('ptab', 'post');
        searchParams.set('postId', String(post.id));
        setSearchParams(searchParams);
        setViewingPostIndex(index);
    };

    const closePostDetail = () => {
        searchParams.delete('postId');
        setSearchParams(searchParams);
        setViewingPostIndex(null);
    };

    const nextPost = () => viewingPostIndex !== null && viewingPostIndex < visiblePosts.length - 1 && openPostDetail(viewingPostIndex + 1);
    const prevPost = () => viewingPostIndex !== null && viewingPostIndex > 0 && openPostDetail(viewingPostIndex - 1);

    // --- HÀM CẬP NHẬT LIKE/COMMENT ---
    const handleUpdatePost = async (postId: string, updates: any) => { 
        setRawPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updates } : p)); 
        if (updates.likedBy && currentUser?.uid) {
            const isLikedNow = updates.likedBy.includes(currentUser.uid);
            await toggleLikePost(postId, currentUser.uid, !isLikedNow);
        }
    };

    const handleUpdateDiary = (diaryId: string, updates: any) => {
        setRawDiaries(prev => prev.map(d => d.id === diaryId ? { ...d, ...updates } : d)); 
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#FFF0F5]/30 text-gray-500 font-medium">Đang tải hồ sơ...</div>;
    if (!userData) return <div className="min-h-screen flex items-center justify-center bg-[#FFF0F5]/30 text-gray-500">Người dùng không tồn tại.</div>;

    const isMyProfile = currentUser?.uid === userId;

    return (
        <div className="relative min-h-screen w-full font-sans bg-[#FFF0F5]/30 flex flex-col items-center text-gray-800">
            <SakuraBackground />

            {/* --- MODALS --- */}
            {viewingPostIndex !== null && visiblePosts[viewingPostIndex] && (
                <PostDetailModal
                    post={visiblePosts[viewingPostIndex]} 
                    user={currentUser}
                    userData={userData}
                    onClose={closePostDetail} 
                    onNext={nextPost}         
                    onPrev={prevPost}         
                    hasNext={viewingPostIndex < visiblePosts.length - 1}
                    hasPrev={viewingPostIndex > 0}
                    onUpdatePost={handleUpdatePost} 
                    onDelete={async () => { }} 
                    readOnly={!isMyProfile}
                />
            )}
            <StoryViewerModal highlight={viewingHighlight} onClose={() => setViewingHighlight(null)} />

            <div className="relative z-10 w-full max-w-5xl flex-1 flex flex-col p-0 md:p-6 lg:p-8">
                <div className="bg-white/40 backdrop-blur-2xl border border-white/60 shadow-xl rounded-[40px] p-6 md:p-10 relative overflow-hidden mb-24">
                    <div className="absolute -top-24 -left-24 w-64 h-64 bg-white/20 rounded-full blur-3xl pointer-events-none"></div>
                    <div className="absolute top-0 right-0 w-full h-1/2 bg-gradient-to-b from-white/30 to-transparent pointer-events-none"></div>

                    <Navbar />

                    <ProfileHeader
                        userData={userData}
                        currentUser={currentUser}
                        totalContentCount={visiblePosts.length + visibleDiaries.length} // Số đếm chính xác
                        uploadingAvatar={false}
                        uploadingCover={false}
                        onImageChange={() => {}} 
                        onEditProfile={() => {}} 
                        readOnly={!isMyProfile}
                        isFollowing={isFollowing}
                        onFollow={handleFollowToggle}
                        onMessage={handleMessageClick}
                    />
                    
                    <ProfileContentTabs
                        currentUser={currentUser}
                        userData={userData}
                        activeTab={activeTab}
                        setActiveTab={handleTabChange} 
                        posts={visiblePosts}   // Đã lọc
                        diaries={visibleDiaries} // Đã lọc
                        highlights={highlights}
                        handleCreatePost={() => { }}
                        handleCreateHighlight={() => { }}
                        handleCreateDiary={async () => { }}
                        onPostClick={openPostDetail} 
                        onHighlightClick={(hl) => setViewingHighlight(hl)}
                        onHighlightMenu={(e) => e.stopPropagation()}
                        loadMorePosts={() => { }}
                        hasMorePosts={false}
                        isLoadingMore={false}
                        onLikeDiary={async (diary) => {
                            if (!currentUser?.uid) return; 
                            const currentUserId = currentUser.uid;
                            
                            const likedByArray = diary.likedBy || []; 
                            const isLiked = likedByArray.includes(currentUserId);
                            const newLikes = isLiked ? Math.max(0, diary.likes - 1) : (diary.likes + 1);
                            
                            handleUpdateDiary(String(diary.id), { 
                                likes: newLikes, 
                                likedBy: isLiked 
                                    ? likedByArray.filter((id: string) => id !== currentUserId) 
                                    : [...likedByArray, currentUserId] 
                            });

                            await toggleLike(String(diary.id), 'diaries', currentUserId, !isLiked);
                        }}
                        onIncrementCommentCount={(id) => {
                            const diary = rawDiaries.find(d => d.id === id); 
                            if (diary) handleUpdateDiary(String(id), { commentsCount: (diary.commentsCount || 0) + 1 });
                        }}
                        readOnly={!isMyProfile}
                    />
                </div>
            </div>

            <BottomNavPlaceholder navigate={navigate} />

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
                @keyframes float {
                    0% { transform: translateY(0) rotate(0deg); }
                    50% { transform: translateY(-20px) rotate(10deg); }
                    100% { transform: translateY(0) rotate(0deg); }
                }
                .animate-float { animation: float linear infinite; }
            `}</style>
        </div>
    );
}