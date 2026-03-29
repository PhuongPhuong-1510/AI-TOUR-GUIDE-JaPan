import { useState, useEffect, useRef, useCallback } from 'react';
import {
  getUserPosts,
  getUserDiaries,
  getUserHighlights,
  createDiary,
  createHighlight,
  createPost,
  getTotalPostsCount,
  getTotalDiariesCount,
  deletePost,
  updateHighlight,
  updateCoverAndAddAsStory,
  removeStoryFromHighlight,
  deleteHighlight,
  addStoryToHighlight,
  commitHighlightChanges,
  toggleLike
} from '../../services/contentService';
import { compressImage } from '../../utils/imageUtils';
import { uploadToCloudinary } from './uploadService';

/**
 * Optimized hook for profile content.
 * - Removes duplicate effects
 * - Minimizes full-refresh calls
 * - Cleans story objects before committing
 * - Only commits "items" when items actually changed
 * - Centralizes upload/compress logic
 */

type NotifyFn = (msg: string, type: 'success' | 'error' | 'loading') => void;

export const useProfileContent = (currentUser: any, showNotification: NotifyFn) => {

  const [confirmAction, setConfirmAction] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    isLoading: boolean;
    onConfirm: (() => Promise<void>) | null;
  }>({
    isOpen: false,
    title: '',
    message: '',
    isLoading: false,
    onConfirm: null,
  });


  // --- DATA STATE ---
  const [posts, setPosts] = useState<any[]>([]);
  const [diaries, setDiaries] = useState<any[]>([]);
  const [highlights, setHighlights] = useState<any[]>([]);

  const [viewingPostIndex, setViewingPostIndex] = useState<number | null>(null);

  const [inputModal, setInputModal] = useState<{ isOpen: boolean; type: 'highlight' | 'diary' | null; isLoading: boolean }>({ isOpen: false, type: null, isLoading: false });

  const [createPostModal, setCreatePostModal] = useState<{ isOpen: boolean; file: File | null }>({ isOpen: false, file: null });

  const [lastPostDoc, setLastPostDoc] = useState<any>(null);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [totalPostsCount, setTotalPostsCount] = useState<number>(0);
  const [totalDiariesCount, setTotalDiariesCount] = useState<number>(0);
  const [viewingHighlight, setViewingHighlight] = useState<any | null>(null);

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; postId: string | null; isLoading: boolean }>({ isOpen: false, postId: null, isLoading: false });

  const [currentHighlightIndex, setCurrentHighlightIndex] = useState<number>(0);

  // Temp file for highlight creation/edit
  const tempHighlightFile = useRef<File | null>(null);

  // A small ref to prevent parallel refreshes
  const isRefreshing = useRef(false);

  const [lastDiaryDoc, setLastDiaryDoc] = useState<any>(null);
  const [hasMoreDiaries, setHasMoreDiaries] = useState(true);
  const [isLoadingMoreDiaries, setIsLoadingMoreDiaries] = useState(false);


  // ------------------ Helpers ------------------
  const uploadAndCompress = async (file: File, maxWidth = 1000, quality = 0.9) => {
    const compressed = await compressImage(file, maxWidth, quality);
    return uploadToCloudinary(compressed);
  };
  const handleIncrementCommentCount = (diaryId: string | number) => {
    setDiaries(prevDiaries => 
      prevDiaries.map(d => 
        // So sánh ID (chuyển về string cho chắc chắn)
        String(d.id) === String(diaryId) 
          ? { ...d, commentsCount: (d.commentsCount || 0) + 1 } // Tăng lên 1
          : d
      )
    );
  };
  const handleLikeDiary = async (diary: any) => {
    if (!currentUser) return;

    // 1. Kiểm tra trạng thái hiện tại
    const isLiked = diary.likedBy?.includes(currentUser.uid);

    // 2. Tính toán giá trị mới (Optimistic Update)
    const newLikesCount = isLiked ? diary.likes - 1 : diary.likes + 1;
    const newLikedBy = isLiked
      ? diary.likedBy.filter((id: string) => id !== currentUser.uid) // Bỏ like
      : [...(diary.likedBy || []), currentUser.uid]; // Thêm like

    // 3. Cập nhật giao diện ngay lập tức
    setDiaries(prevDiaries => 
      prevDiaries.map(d => 
        d.id === diary.id 
          ? { ...d, likes: newLikesCount, likedBy: newLikedBy } 
          : d
      )
    );

    // 4. Gọi API Server (Backend)
    // Lưu ý: collectionName là 'diaries'
    await toggleLike(diary.id, 'diaries', currentUser.uid, isLiked);
  };

  const cleanStoryForDb = (story: any) => {
    // Remove transient properties: file, temporaryBlobUrl, isEditing, etc.
    const { file, temporaryBlobUrl, isEditing, _temp, ...rest } = story || {};
    return rest;
  };

  const storiesAreEqual = (a: any[] = [], b: any[] = []) => {
    if (a.length !== b.length) return false;
    // Compare by id + src (basic) to determine equality
    for (let i = 0; i < a.length; i++) {
      if (a[i].id !== b[i].id || a[i].src !== b[i].src) return false;
    }
    return true;
  };

  // ------------------ Core: refreshContent ------------------
  const refreshContent = useCallback(async () => {
    if (!currentUser?.uid) return;
    if (isRefreshing.current) return;
    isRefreshing.current = true;

    try {
      const [postRes, diaryRes, h, pCount, dCount] = await Promise.all([
        getUserPosts(currentUser.uid, null),
        getUserDiaries(currentUser.uid,null),
        getUserHighlights(currentUser.uid),
        getTotalPostsCount(currentUser.uid),
        getTotalDiariesCount(currentUser.uid),
      ]);

      setPosts(postRes.posts || []);
      setLastPostDoc(postRes.lastDoc || null);
      setHasMorePosts((postRes.posts || []).length === 10);

      // 👇 SỬA Ở ĐÂY: Format lại Diaries trước khi set state
      // Logic: Nếu trong DB thiếu userName/avatar, tự động điền thông tin currentUser vào
      // Trong useProfileContent.ts

      const fetchedDiaries = diaryRes.diaries || [];
      setLastDiaryDoc(diaryRes.lastDoc || null);
      setHasMoreDiaries(fetchedDiaries.length === 10);

      const formattedDiaries = fetchedDiaries.map((diary: any) => ({
        ...diary,
        userAvatar: currentUser.photoURL || diary.userAvatar || "https://i.pravatar.cc/150",
        userName: currentUser.displayName || diary.userName || "Bạn",
        commentsCount: diary.commentsCount || 0
      }));
      setDiaries(formattedDiaries);

      setHighlights(h || []);
      setTotalPostsCount(typeof pCount === 'number' ? pCount : 0);
      setTotalDiariesCount(typeof dCount === 'number' ? dCount : 0);
    } catch (error) {
      console.error('Lỗi tải nội dung:', error);
    } finally {
      isRefreshing.current = false;
    }
  }, [currentUser]);

  // Single effect on user change
  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  // ------------------ Pagination: loadMorePosts ------------------
  const loadMorePosts = async () => {
    if (!currentUser?.uid || !lastPostDoc || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const res = await getUserPosts(currentUser.uid, lastPostDoc);
      if (res.posts && res.posts.length > 0) {
        setPosts(prev => [...prev, ...res.posts]);
        setLastPostDoc(res.lastDoc || null);
        if (res.posts.length < 10) setHasMorePosts(false);
      } else {
        setHasMorePosts(false);
      }
    } catch (error) {
      console.error('Lỗi tải thêm:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // ------------------ Pagination: loadMoreDiaries ------------------
  const loadMoreDiaries = async () => {
    if (!currentUser?.uid || !lastDiaryDoc || isLoadingMoreDiaries) return;
    setIsLoadingMoreDiaries(true);
    try {
      const res = await getUserDiaries(currentUser.uid, lastDiaryDoc);
      if (res.diaries && res.diaries.length > 0) {
        
        const formattedNewDiaries = res.diaries.map((diary: any) => ({
          ...diary,
          userAvatar: currentUser.photoURL || diary.userAvatar || "https://i.pravatar.cc/150",
          userName: currentUser.displayName || diary.userName || "Bạn",
          commentsCount: diary.commentsCount || 0
        }));

        setDiaries(prev => [...prev, ...formattedNewDiaries]);
        setLastDiaryDoc(res.lastDoc || null);
        if (res.diaries.length < 10) setHasMoreDiaries(false);
      } else {
        setHasMoreDiaries(false);
      }
    } catch (error) {
      console.error('Lỗi tải thêm nhật ký:', error);
    } finally {
      setIsLoadingMoreDiaries(false);
    }
  };

  // ------------------ Post handlers ------------------
  const handleSelectFilePost = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) return showNotification('File không hợp lệ! Chỉ chấp nhận Ảnh hoặc Video.', 'error');

    setCreatePostModal({ isOpen: true, file });
    // Reset input value to allow selecting same file again (best-effort)
    try { e.currentTarget.value = ''; } catch (err) { /* ignore */ }
  };

  // MỚI: Thêm tham số audio (mặc định là null để không bị lỗi code cũ)
const handleConfirmUploadPost = async (
  caption: string, 
  userProfileData: any, 
  audio: any = null, 
  location: string = "",
  privacy: 'public' | 'friends' | 'private' = 'public' // 🌟 THÊM THAM SỐ NÀY
) => {
  const file = createPostModal.file;
  if (!file || !currentUser) return;

  try {
    let fileToUpload = file;
    const isImage = file.type.startsWith('image/');
    if (isImage) {
      try { fileToUpload = await compressImage(file, 1000, 0.9); } catch (err) { console.warn(err); }
    }

    const uploadData = await uploadToCloudinary(fileToUpload);
    const authorName = userProfileData?.fullName || currentUser.displayName || 'Người dùng';
    const authorAvatar = userProfileData?.photoURL || currentUser.photoURL || 'https://i.pravatar.cc/150';

    await createPost(
      currentUser.uid,
      { url: uploadData.url, type: isImage ? 'image' : 'video' },
      caption,
      { displayName: authorName, photoURL: authorAvatar },
      audio,
      location,
      privacy // 🌟 TRUYỀN PRIVACY VÀO ĐÂY ĐỂ LƯU XUỐNG DB
    );

    await refreshContent();
    showNotification('Đăng thành công! 📸', 'success');
    setCreatePostModal({ isOpen: false, file: null });
  } catch (error) {
    console.error(error);
    showNotification('Lỗi đăng bài!', 'error');
  }
};

  const handleDeletePostRequest = (postId: string) => setDeleteModal({ isOpen: true, postId, isLoading: false });

  const confirmDeletePost = async () => {
    const { postId } = deleteModal;
    if (!currentUser || !postId) return;

    setDeleteModal(prev => ({ ...prev, isLoading: true }));
    try {
      const success = await deletePost(postId);
      if (success) {
        setPosts(prev => prev.filter(p => p.id !== postId));
        setViewingPostIndex(null);
        setTotalPostsCount(prev => Math.max(0, prev - 1));
        setDeleteModal({ isOpen: false, postId: null, isLoading: false });
        showNotification('Đã xóa bài viết!', 'success');
      } else {
        showNotification('Xóa thất bại, thử lại sau!', 'error');
        setDeleteModal(prev => ({ ...prev, isLoading: false }));
      }
    } catch (error) {
      console.error(error);
      showNotification('Lỗi khi xóa bài!', 'error');
      setDeleteModal(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleUpdatePost = (postId: string, updates: { likes?: number; commentsCount?: number; likedBy?: string[] }) => {
    setPosts(prevPosts => prevPosts.map(post => (post.id === postId ? { ...post, ...updates } : post)));
  };

  // ------------------ Highlight & Diary ------------------
  const handleHighlightFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return showNotification('Ảnh bìa highlight phải là ảnh!', 'error');
    tempHighlightFile.current = file;
    setInputModal({ isOpen: true, type: 'highlight', isLoading: false });
    try { e.currentTarget.value = ''; } catch (err) { /* ignore */ }
  };

  // Trong contentManager / useProfileContent
  // Trong useProfileContent.ts

  const handleCreateDiaryFull = async (
  caption: string, 
  files: File[], 
  location: string = "",
  privacy: 'public' | 'friends' | 'private' = 'public' // 🌟 THÊM THAM SỐ NÀY
) => {
  console.log("🚀 [TRẠM 3 - HOOK] Hook chuẩn bị gửi privacy xuống Service:", privacy); // <--- THÊM DÒNG NÀY
  if (!currentUser?.uid) return;

  try {
    showNotification('Đang tạo nhật ký...', 'loading');

    const mediaItems = await Promise.all(files.map(async (file) => {
      const isImage = file.type.startsWith('image/');
      let fileToUpload = file;
      if (isImage) fileToUpload = await compressImage(file, 1000, 0.9);
      const uploadData = await uploadToCloudinary(fileToUpload);
      return { url: uploadData.url, type: isImage ? 'image' : 'video' };
    }));

    const newDiary = {
      media: mediaItems,
      caption: caption,
      location: location,
      travelDate: new Date().toISOString(),
      userName: currentUser.displayName || "Bạn",
      userAvatar: currentUser.photoURL || "https://i.pravatar.cc/150",
      privacy: privacy // 🌟 THÊM TRƯỜNG PRIVACY VÀO ĐÂY
    };

    await createDiary(currentUser.uid, newDiary);
    await refreshContent();
    showNotification('Tạo nhật ký thành công!', 'success');
  } catch (error) {
    console.error(error);
    showNotification('Lỗi tạo nhật ký!', 'error');
  }
};

  const handleModalSubmit = async (inputValue: string) => {
    if (!currentUser?.uid) return;
    setInputModal(prev => ({ ...prev, isLoading: true }));

    try {
      if (inputModal.type === 'highlight') {
        const file = tempHighlightFile.current;
        if (!file) throw new Error('File ảnh bị mất');
        const uploadData = await uploadAndCompress(file, 500, 0.8);
        await createHighlight(currentUser.uid, inputValue, uploadData.url);
        tempHighlightFile.current = null;
        showNotification('Tạo tin thành công!', 'success');
      } else if (inputModal.type === 'diary') {
        // 👇 SỬA Ở ĐÂY: Thêm userName/Avatar vào mockData
        const mockData:any = {
          media: [{
            url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&q=80',
            type: 'image'
          }],
          caption: inputValue,
          location: '',
          travelDate: new Date().toISOString(),
          userName: currentUser.displayName || "Bạn",
          userAvatar: currentUser.photoURL || "https://i.pravatar.cc/150",
          privacy: 'public' as const
        };
        await createDiary(currentUser.uid, mockData);
        showNotification('Tạo nhật ký thành công!', 'success');
      }

      await refreshContent();
      setInputModal({ isOpen: false, type: null, isLoading: false });
    } catch (error) {
      console.error(error);
      showNotification('Có lỗi xảy ra!', 'error');
      setInputModal(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleAddStoryToHighlight = async (highlightId: string, file: File) => {
    try {
      showNotification('Đang thêm ảnh...', 'loading');
      const uploadData = await uploadAndCompress(file, 1000, 0.9);
      // addStoryToHighlight expects media object compatible with service
      await addStoryToHighlight(highlightId, { url: uploadData.url, type: file.type.startsWith('image/') ? 'image' : 'video' });
      await refreshContent();
      showNotification('Đã thêm vào Highlight!', 'success');
    } catch (error) {
      console.error(error);
      showNotification('Lỗi thêm ảnh!', 'error');
    }
  };

  // Remove story: prefer to perform a server-side precise update (not arrayRemove with transient objects)
  const handleRemoveStory = async (highlightId: string, storyId: string) => {
    const confirmed = window.confirm('Xóa ảnh này khỏi Highlight?');
    if (!confirmed) return;

    try {
      // Optimistic UI update
      setHighlights(prev => prev.map(hl => hl.id === highlightId ? { ...hl, items: hl.items.filter((it: any) => it.id !== storyId) } : hl));

      // On server: load doc, filter items server-side (commitHighlightChanges or custom API)
      // Here we use removeStoryFromHighlight if story object is full and stable; otherwise, commit filtered items
      const hl = highlights.find(h => h.id === highlightId);
      if (!hl) {
        await refreshContent();
        showNotification('Đã xóa ảnh!', 'success');
        return;
      }

      // Prefer commitHighlightChanges with filtered items to avoid arrayRemove pitfalls
      const filtered = (hl.items || []).filter((it: any) => it.id !== storyId).map(cleanStoryForDb);
      await commitHighlightChanges(highlightId, { items: filtered });

      showNotification('Đã xóa ảnh!', 'success');
    } catch (error) {
      console.error(error);
      showNotification('Lỗi xóa ảnh!', 'error');
      // Revert UI by refreshing
      await refreshContent();
    }
  };

  const handleDeleteHighlight = async (highlightId: string): Promise<boolean> => {
    const confirmed = window.confirm('Bạn có chắc chắn muốn xóa bộ sưu tập này không?');
    if (!confirmed) return false;

    try {
      await deleteHighlight(highlightId);
      setHighlights(prev => prev.filter(hl => hl.id !== highlightId));
      showNotification('Đã xóa bộ sưu tập!', 'success');
      return true;
    } catch (error) {
      console.error(error);
      showNotification('Lỗi xóa bộ sưu tập!', 'error');
      return false;
    }
  };

  // Full update for highlight (title + optional cover + items)
  const handleEditHighlight = async (
    highlightId: string,
    currentTitle: string,
    newTitle: string,
    newCoverFile: File | undefined,
    finalStories: any[]
  ): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      showNotification('Đang cập nhật...', 'loading');

      // Build payload only with changed fields
      const payload: any = {};

      // Title
      if (newTitle && newTitle !== currentTitle) payload.title = newTitle;

      // Cover
      if (newCoverFile) {
        const uploadData = await uploadAndCompress(newCoverFile, 800, 0.9);
        payload.cover = uploadData.url;
      }

      // Items: clean finalStories and only send if changed
      const cleanedFinalStories = (finalStories || []).map((s: any) => {
        // If s has a file (newly added local file), upload it and replace
        if (s.file instanceof File) {
          // we'll mark with a placeholder - actual upload handled next
          return { ...s, _needsUpload: true };
        }
        return cleanStoryForDb(s);
      });

      // Upload any new story files serially (could be parallel, but keep it simple)
      const uploadedStories: any[] = [];
      for (let i = 0; i < cleanedFinalStories.length; i++) {
        const s = cleanedFinalStories[i];
        if (s._needsUpload && s.file instanceof File) {
          const res = await uploadAndCompress(s.file, 1000, 0.9);
          uploadedStories.push({ id: s.id || crypto.randomUUID(), src: res.url, type: s.type || 'image', createdAt: s.createdAt || new Date().toISOString() });
        } else if (!s._needsUpload) {
          uploadedStories.push(cleanStoryForDb(s));
        }
      }

      // Determine if items changed compared to server's highlight
      const serverHl = highlights.find(h => h.id === highlightId);
      const serverItems = serverHl?.items || [];

      // If items differ, include them in payload
      if (!storiesAreEqual(serverItems, uploadedStories)) {
        payload.items = uploadedStories;
      }

      // If payload empty -> nothing changed
      if (Object.keys(payload).length === 0) {
        showNotification('Không có thay đổi nào.', 'success');
        return true;
      }

      const success = await commitHighlightChanges(highlightId, payload);
      if (success) {
        await refreshContent();
        showNotification('Cập nhật thành công!', 'success');
        return true;
      }

      showNotification('Cập nhật thất bại!', 'error');
      return false;
    } catch (error) {
      console.error('Lỗi cập nhật highlight:', error);
      showNotification('Lỗi cập nhật!', 'error');
      return false;
    }
  };

  const handleUpdateHighlightFull = async (id: string, title: string, coverFile?: File) => {
    try {
      showNotification('Đang cập nhật...', 'loading');
      if (coverFile) {
        const uploadData = await uploadAndCompress(coverFile, 500, 0.8);
        await updateCoverAndAddAsStory(id, uploadData.url, title);
      } else {
        await updateHighlight(id, { title });
      }
      await refreshContent();
      showNotification('Cập nhật thành công!', 'success');
      return true;
    } catch (error) {
      console.error(error);
      showNotification('Lỗi cập nhật!', 'error');
      return false;
    }
  };

  return {
    // data
    posts,
    diaries,
    highlights,
    totalPostsCount,
    totalDiariesCount,

    // UI state
    inputModal,
    setInputModal,
    viewingPostIndex,
    createPostModal,
    setCreatePostModal,
    deleteModal,
    setDeleteModal,
    viewingHighlight,
    setViewingHighlight,

    // pagination
    loadMorePosts,
    hasMorePosts,
    isLoadingMore,

    loadMoreDiaries,
    hasMoreDiaries,
    isLoadingMoreDiaries,

    // handlers
    handleSelectFilePost,
    handleConfirmUploadPost,
    handleHighlightFileSelect,
    handleCreateDiaryFull,
    handleModalSubmit,
    handleLikeDiary, // <--- Export hàm này ra
    handleIncrementCommentCount,
    openPostDetail: (i: number) => setViewingPostIndex(i),
    closePostDetail: () => setViewingPostIndex(null),
    nextPost: () => viewingPostIndex !== null && setViewingPostIndex(prev => (prev !== null ? Math.min(prev + 1, posts.length - 1) : prev)),
    prevPost: () => viewingPostIndex !== null && setViewingPostIndex(prev => (prev !== null ? Math.max(prev - 1, 0) : prev)),

    // post operations
    handleUpdatePost,
    requestDeletePost: handleDeletePostRequest,
    confirmDeletePost,

    // highlight/diary operations
    handleAddStoryToHighlight,
    handleRemoveStory,
    handleDeleteHighlight,
    handleEditHighlight,
    handleUpdateHighlightFull,

    currentHighlightIndex,
    setCurrentHighlightIndex,


    // refresh
    refreshContent,
  } as const;
};
