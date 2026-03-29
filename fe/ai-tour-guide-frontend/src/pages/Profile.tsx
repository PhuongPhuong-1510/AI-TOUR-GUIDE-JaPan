// src/pages/ProfilePage.tsx
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom'; // <--- 1. THÊM DÒNG NÀY VÀO
// COMPONENTS
import Navbar from '../components/profile/Navbar';
import EditProfileModal from '../components/profile/EditProfileModal';
import ProfileContentTabs from '../components/profile/ProfileContentTabs';
import InputModal from '../components/profile/InputModal';
import CustomToast from '../components/profile/CustomToast';
import ProfileHeader from '../components/profile/ProfileHeader';
import PostDetailModal from '../components/profile/PostDetailModal';
import CreatePostModal from '../components/profile/CreatePostModal';
import ConfirmModal from '../components/profile/ConfirmModal'; // <--- IMPORT MỚI
// SERVICES & UTILS
import { useAuth } from '../context/AuthContext';
import { updateUserProfile, subscribeToUserProfile, UserProfileData } from '../services/userService';
import { compressImage } from '../utils/imageUtils';
import { uploadToCloudinary } from '../components/profile/uploadService'; // Check path
import { useProfileContent } from '../components/profile/useProfileContent'; // Check path
import StoryViewerModal from '../components/profile/StoryViewerModal'; // Import Modal
import EditHighlightModal from '../components/profile/EditHighlightModal'; // Import Modal
import { toggleFollow } from '../services/contentService';
import SettingsPrivacyModal from '../components/profile/SettingsPrivacyModal';
export default function ProfilePage() {
  const { currentUser, userProfile } = useAuth();
  // --- 1. STATE CƠ BẢN (Khai báo đầu tiên) ---
  const [userData, setUserData] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false); // <--- THÊM DÒNG NÀY
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [editingHighlight, setEditingHighlight] = useState<any>(null);

  // --- 2. STATE NOTIFICATION ---
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' | 'loading' | null }>({ message: '', type: null });
  const showNotification = (message: string, type: 'success' | 'error' | 'loading') => setNotification({ message, type });
  const closeNotification = () => setNotification({ message: '', type: null });

  // --- 3. CUSTOM HOOK CONTENT (Phải khai báo trước khi dùng để lọc) ---
  const contentManager = useProfileContent(currentUser, showNotification);

  // --- 4. LOGIC KIỂM SOÁT QUYỀN RIÊNG TƯ (PRIVACY FILTER) ---
  const activeTab = (searchParams.get('ptab') as 'post' | 'diary') || 'post';
  const isOwner = currentUser?.uid === userData?.uid;
  const isFriend = userProfile?.followingIds?.includes(userData?.uid || '') &&
    userProfile?.followerIds?.includes(userData?.uid || '');

  // Hàm lọc danh sách hiển thị dựa trên mối quan hệ
  const filterByPrivacy = (items: any[]) => {
    if (!items) return [];
    return items.filter(item => {
      if (isOwner) return true; // Chủ nhà: Thấy tất cả
      const privacy = item.privacy || 'public';
      if (privacy === 'private') return false; // Khách: Ẩn bài "Chỉ mình tôi"
      if (privacy === 'friends') return isFriend; // Chỉ hiện nếu là Bạn bè
      return true; // Công khai: Ai cũng thấy
    });
  };

  const visiblePosts = filterByPrivacy(contentManager.posts);
  const visibleDiaries = filterByPrivacy(contentManager.diaries);

  // --- 5. HÀM XỬ LÝ (HANDLERS) ---
  const handleTabChange = (newTab: 'post' | 'diary') => {
    searchParams.set('ptab', newTab);
    setSearchParams(searchParams);
  };

  const handleOpenPost = (index: number) => {
    // Tìm post trong danh sách đã lọc (visiblePosts)
    const post = visiblePosts[index];
    if (!post) return;

    searchParams.set('tab', 'profile');
    searchParams.set('ptab', 'post');
    searchParams.set('postId', String(post.id));
    setSearchParams(searchParams);

    // Đồng bộ Index với mảng gốc trong Hook để Modal Detail hiển thị đúng
    const realIndex = contentManager.posts.findIndex(p => p.id === post.id);
    if (realIndex !== -1) contentManager.openPostDetail(realIndex);
  };

  const handleClosePost = () => {
    searchParams.delete('postId');
    setSearchParams(searchParams);
    contentManager.closePostDetail();
  };

  const handleFollowToggle = async () => {
    if (!currentUser || !userData || isOwner) return;
    const isCurrentlyFollowing = userProfile?.followingIds?.includes(userData.uid) || false;
    try {
      await toggleFollow(currentUser.uid, userData.uid, isCurrentlyFollowing);
    } catch (error) {
      console.error("Lỗi follow:", error);
      showNotification('Thao tác thất bại!', 'error');
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'photoURL' | 'coverPhotoURL') => {
    const file = e.target.files?.[0];
    if (!file || !currentUser?.uid) return;
    type === 'photoURL' ? setUploadingAvatar(true) : setUploadingCover(true);
    try {
      const maxWidth = type === 'photoURL' ? 500 : 1200;
      const compressed = await compressImage(file, maxWidth, 0.8);
      const uploadData = await uploadToCloudinary(compressed);
      await updateUserProfile(currentUser.uid, { [type]: uploadData.url });
      showNotification('Cập nhật thành công!', 'success');
    } catch (error) {
      showNotification('Lỗi cập nhật ảnh!', 'error');
    } finally {
      type === 'photoURL' ? setUploadingAvatar(false) : setUploadingCover(false);
      e.target.value = '';
    }
  };

  // --- 6. EFFECTS (Lắng nghe dữ liệu) ---
  useEffect(() => {
    if (currentUser?.uid) {
      const unsub = subscribeToUserProfile(currentUser.uid, (data) => {
        setUserData(data);
        setLoading(false);
      });
      return () => unsub();
    } else {
      setLoading(false);
    }
  }, [currentUser]);

  // Effect xử lý link Deep-link khi có postId trên URL
  useEffect(() => {
    const postIdFromUrl = searchParams.get('postId');
    if (postIdFromUrl && visiblePosts.length > 0) {
      const index = visiblePosts.findIndex(p => String(p.id) === postIdFromUrl);
      if (index !== -1 && contentManager.viewingPostIndex === null) {
        handleOpenPost(index);
      }
    }
  }, [searchParams, visiblePosts]);

  // Logic kiểm tra Modal đang mở để ẩn Navbar (UX)
  const isAnyModalOpen = isEditOpen ||
    contentManager.inputModal.isOpen ||
    contentManager.createPostModal.isOpen ||
    contentManager.viewingPostIndex !== null;

  if (loading) return <div className="p-10 text-center text-gray-500">Đang tải hồ sơ...</div>;
  if (!userData) return <div className="p-10 text-center text-gray-500">Không tìm thấy thông tin.</div>;
  return (
    <>
      {/* --- TOAST --- */}
      <CustomToast message={notification.message} type={notification.type} onClose={closeNotification} />

      {/* --- 1. MODAL NHẬP LIỆU (Highlight/Diary) --- */}
      <InputModal
        isOpen={contentManager.inputModal.isOpen}
        onClose={() => contentManager.setInputModal({ ...contentManager.inputModal, isOpen: false })}
        onSubmit={contentManager.handleModalSubmit}
        title={contentManager.inputModal.type === 'highlight' ? "Tên Tin Nổi Bật" : "Tiêu đề Nhật ký"}
        placeholder="Nhập nội dung..."
        isLoading={contentManager.inputModal.isLoading}
      />

      {/* --- 2. MODAL XEM CHI TIẾT POST --- */}
      {contentManager.viewingPostIndex !== null && (
        <PostDetailModal
          post={contentManager.posts[contentManager.viewingPostIndex]}
          user={currentUser}
          userData={userData} // Truyền userData
          onClose={handleClosePost}
          onNext={contentManager.nextPost}
          onPrev={contentManager.prevPost}
          hasNext={contentManager.viewingPostIndex < contentManager.posts.length - 1}
          hasPrev={contentManager.viewingPostIndex > 0}
          onUpdatePost={contentManager.handleUpdatePost} // Hàm update realtime
          onDelete={() => contentManager.requestDeletePost(contentManager.posts[contentManager.viewingPostIndex!].id)} />
      )}
      <ConfirmModal
        isOpen={contentManager.deleteModal.isOpen}
        onClose={() => contentManager.setDeleteModal({ ...contentManager.deleteModal, isOpen: false })}
        onConfirm={contentManager.confirmDeletePost}
        title="Xóa bài viết?"
        message="Bài viết này sẽ bị xóa vĩnh viễn và không thể khôi phục. Bạn có chắc chắn không?"
        isLoading={contentManager.deleteModal.isLoading}
      />

      {/* --- 3. MODAL TẠO BÀI VIẾT --- */}
      <CreatePostModal
        isOpen={contentManager.createPostModal.isOpen}
        file={contentManager.createPostModal.file}
        onClose={() => contentManager.setCreatePostModal({ isOpen: false, file: null })}
        onConfirm={async (caption, audio, location, privacy) =>
          // Chỉ truyền 4 biến này, userData được lấy trực tiếp trong Hook (hoặc bạn phải bỏ userData ra khỏi hàm Hook)
          await contentManager.handleConfirmUploadPost(caption, userData, audio, location, privacy)
        }
        currentUser={currentUser}
        userData={userData}
      />
      <StoryViewerModal
        highlight={contentManager.viewingHighlight}
        onClose={() => contentManager.setViewingHighlight(null)}
      />
      {editingHighlight && (
        <EditHighlightModal
          isOpen={!!editingHighlight}
          highlight={editingHighlight}
          onClose={() => setEditingHighlight(null)}

          // 1. Hàm cập nhật Tên/Bìa
          // Trong src/pages/ProfilePage.tsx (Lời gọi onUpdate)
          onUpdate={(id, newTitle, file, finalStories) =>
            contentManager.handleEditHighlight(
              id,
              editingHighlight.title, // <--- currentTitle cũ
              newTitle,
              file,
              finalStories,
            )
          }
          // 2. Hàm xóa Highlight
          onDeleteHighlight={contentManager.handleDeleteHighlight}

        // 3. Hàm thêm Story

        />
      )}

      {/* --- 4. MODAL CHỈNH SỬA HỒ SƠ --- */}
      {/* --- MODAL CHỈNH SỬA HỒ SƠ --- */}
      {currentUser && userData && (
        <EditProfileModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          userData={userData}
          userId={currentUser.uid}
        />
      )}

      {/* --- MODAL CÀI ĐẶT & BẢO MẬT --- */}
      {currentUser && userData && (
        <SettingsPrivacyModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          userData={userData}
          currentUser={currentUser}
        />
      )}

      {/* === MAIN CONTENT === */}
      <div className="w-full font-sans pb-32 animate-fadeIn mx-auto px-2 md:px-0">
        <div className="bg-white/40 backdrop-blur-2xl border border-white/60 shadow-[0_8px_32px_rgba(31,38,135,0.15)] rounded-[40px] p-6 md:p-10 relative overflow-hidden">

          {/* Background Effects */}
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-white/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute top-0 right-0 w-full h-1/2 bg-gradient-to-b from-white/30 to-transparent pointer-events-none"></div>

          {/* Ẩn Navbar khi có bất kỳ Modal nào đang mở */}
          {!isAnyModalOpen && !isSettingsOpen && (
     <Navbar onSettingsClick={() => setIsSettingsOpen(true)} />
  )}

          <ProfileHeader
            userData={userData}
            currentUser={currentUser}
            isFollowing={userProfile?.followingIds?.includes(userData.uid) || userData.followerIds?.includes(currentUser?.uid || '')}
            onFollow={handleFollowToggle}
            onEditProfile={() => setIsEditOpen(true)}
            readOnly={!isOwner} // Tận dụng biến isOwner đã tạo ở trên
            totalContentCount={visiblePosts.length + visibleDiaries.length} // Hiển thị số lượng bài mà người này được phép thấy
            uploadingAvatar={uploadingAvatar}
            uploadingCover={uploadingCover}
            onImageChange={handleImageChange}
          />

          <ProfileContentTabs
            currentUser={currentUser}
            userData={userData} // <--- TRUYỀN DỮ LIỆU USER TỪ FIRESTORE VÀO ĐÂY
            readOnly={!isOwner}
            onIncrementCommentCount={contentManager.handleIncrementCommentCount}

            activeTab={activeTab}
            setActiveTab={handleTabChange}
            // Data
            posts={visiblePosts}
            diaries={visibleDiaries}

            highlights={contentManager.highlights}
            // Handlers
            handleCreatePost={contentManager.handleSelectFilePost}
            handleCreateHighlight={contentManager.handleHighlightFileSelect}
            handleCreateDiary={async (caption, files, location, privacy) =>
              await contentManager.handleCreateDiaryFull(caption, files, location, privacy)
            }
            onPostClick={handleOpenPost}
            // Pagination
            loadMorePosts={contentManager.loadMorePosts}
            hasMorePosts={contentManager.hasMorePosts}
            isLoadingMore={contentManager.isLoadingMore}
            onHighlightClick={(hl) => {
              contentManager.setViewingHighlight(hl);
              contentManager.setCurrentHighlightIndex(0);
              ; // reset index về 0
            }}
            onLikeDiary={contentManager.handleLikeDiary} // <--- TRUYỀN HÀM VÀO ĐÂY

            onHighlightMenu={(e: React.MouseEvent, hl: any) => { // Khai báo kiểu rõ ràng
              e.stopPropagation();
              setEditingHighlight(hl);
            }}
            loadMoreDiaries={contentManager.loadMoreDiaries}
            hasMoreDiaries={contentManager.hasMoreDiaries}
            isLoadingMoreDiaries={contentManager.isLoadingMoreDiaries}
          />

        </div>
      </div>
    </>
  );
}