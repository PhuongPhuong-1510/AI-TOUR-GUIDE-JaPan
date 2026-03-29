import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  where,
  doc,
  getDoc,
  arrayUnion,
  arrayRemove,
  increment,
  updateDoc,
  deleteDoc,
  limit,
  startAfter,
  QueryDocumentSnapshot, DocumentData,
  getCountFromServer // <--- Đã thêm 2 cái này để fix lỗi TS
} from 'firebase/firestore';
import { db } from '../firebase';
import { writeBatch } from 'firebase/firestore';

export type AudioMeta = {
  source: 'pixabay' | 'mixkit' | 'cc' | 'itunes'; // <--- Thêm 'itunes'
  trackId?: string;
  title: string;
  artist?: string;
  url: string;          // mp3/preview link
  duration?: number;    // seconds
  startAt?: number;     // seconds
  volume?: number;      // 0..1
  attributionText?: string;
  coverUrl?: string;    // <--- Thêm dòng này để chứa ảnh bìa bài hát
};
// --- A. XỬ LÝ BÀI VIẾT (GRID PHOTOS - ROOT COLLECTION) ---

/**
 * 1. Lấy danh sách bài viết của 1 user cụ thể (Dùng cho Profile)
 * @param userId ID của người dùng
 * @returns Mảng các bài viết (post)
 */
export const getUserPosts = async (userId: string, lastDoc: QueryDocumentSnapshot<DocumentData> | null = null) => {
  try {
    const postsRef = collection(db, 'posts');
    const pageSize = 10; // Giới hạn 10 bài

    let q;

    if (lastDoc) {
      // Nếu có lastDoc -> Tải tiếp từ sau bài đó
      q = query(
        postsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        startAfter(lastDoc),
        limit(pageSize)
      );
    } else {
      // Nếu không có lastDoc -> Tải trang đầu tiên
      q = query(
        postsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(pageSize)
      );
    }

    const snapshot = await getDocs(q);

    // Lấy document cuối cùng để dùng cho lần sau (handle snapshot rỗng)
    const lastVisible = snapshot.empty ? null : snapshot.docs[snapshot.docs.length - 1];

    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Trả về cả dữ liệu và con trỏ lastVisible
    return { posts: data, lastDoc: lastVisible };

  } catch (error) {
    console.error("Lỗi lấy bài viết:", error);
    return { posts: [], lastDoc: null };
  }
};

/**
 * 2. Lấy TẤT CẢ bài viết (Dùng cho News Feed)
 * @returns Mảng các bài viết (post)
 */
export const getAllPosts = async () => {
  try {
    const postsRef = collection(db, 'posts');
    const q = query(postsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    // (Nâng cao: Ở đây nên map thêm thông tin user vào bài viết để hiển thị avatar/tên)
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Lỗi lấy News Feed:', error);
    return [];
  }
};

/**
 * 3. Tạo bài viết mới
 * @param userId ID của người dùng tạo
 * @param media Object chứa url và type của media ('image'/'video')
 * @param caption Nội dung chú thích
 * @returns true nếu thành công, false nếu thất bại
 */
// src/services/contentService.ts

// SỬA HÀM createPost: Thêm tham số audio
/**
 * 3. Tạo bài viết mới
 * @param privacy Chế độ xem: 'public' | 'friends' | 'private'
 */
export const createPost = async (
  userId: string, 
  media: { url: string, type: string }, 
  caption: string = "",
  userInfo: { displayName: string, photoURL: string },
  audio: AudioMeta | null = null,
  location: string = "",
  privacy: 'public' | 'friends' | 'private' = 'public' // <--- THÊM THAM SỐ NÀY
) => {
  try {
    const postsRef = collection(db, 'posts');

    const postData: any = {
      userId: userId,
      userName: userInfo.displayName || "Người dùng",
      userAvatar: userInfo.photoURL || "https://i.pravatar.cc/150",
      src: media.url,
      type: media.type,
      content: caption,
      location: location,
      privacy: privacy, // <--- LƯU TRƯỜNG PRIVACY VÀO DATABASE
      likes: 0,
      likedBy: [],
      commentsCount: 0,
      createdAt: serverTimestamp()
    };

    if (audio) {
      postData.audio = audio;
    }

    const docRef = await addDoc(postsRef, postData);
    await updateDoc(docRef, { createdAt: serverTimestamp() });

    return true;
  } catch (error) {
    console.error("Lỗi đăng bài:", error);
    return false;
  }
};

/**
 * Xóa bài viết (Posts)
 * @param postId ID của bài viết cần xóa
 * @returns true nếu thành công, false nếu thất bại
 */
export const deletePost = async (postId: string) => {
  try {
    await deleteDoc(doc(db, 'posts', postId));
    return true;
  } catch (error) {
    console.error('Lỗi xóa bài:', error);
    return false;
  }
};

// --- B. XỬ LÝ NHẬT KÝ (BLOGS/DIARIES - ROOT COLLECTION) ---

/**
 * 4. Lấy danh sách nhật ký của 1 user (Có phân trang)
 * @param userId ID của người dùng
 * @param lastDoc Document cuối cùng của lần tải trước
 * @returns Object chứa mảng diaries và lastDoc cho lần tải tiếp theo
 */
export const getUserDiaries = async (userId: string, lastDoc: QueryDocumentSnapshot<DocumentData> | null = null) => {
  try {
    const diariesRef = collection(db, 'diaries');
    const pageSize = 10; // Giới hạn 10 bài mỗi lần tải

    let q;

    if (lastDoc) {
      // Nếu có lastDoc -> Tải tiếp từ sau bài đó
      q = query(
        diariesRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        startAfter(lastDoc),
        limit(pageSize)
      );
    } else {
      // Nếu không có lastDoc -> Tải trang đầu tiên
      q = query(
        diariesRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(pageSize)
      );
    }

    const snapshot = await getDocs(q);

    // Lấy document cuối cùng để làm mốc cho lần tải sau
    const lastVisible = snapshot.empty ? null : snapshot.docs[snapshot.docs.length - 1];
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Trả về dạng object { diaries, lastDoc } giống hệt post
    return { diaries: data, lastDoc: lastVisible };

  } catch (error) {
    console.error('Lỗi lấy nhật ký:', error);
    // Xử lý lỗi cũng phải trả về object để không bị crash app
    return { diaries: [], lastDoc: null }; 
  }
};

/**
 * 5. Tạo nhật ký mới
 * @param userId ID của người dùng tạo
 * @param data Object chứa thông tin nhật ký
 * @returns true nếu thành công, false nếu thất bại
 */
// services/contentService.ts

/**
 * 5. Tạo nhật ký mới
 */
export const createDiary = async (userId: string, data: {
  media: { url: string, type: string }[],
  caption: string,
  location?: string,
  travelDate?: string,
  privacy?: 'public' | 'friends' | 'private' // <--- CẬP NHẬT INTERFACE
}) => {
  try {
    console.log("🚀 [TRẠM 4 - DATABASE] Giá trị privacy chuẩn bị lưu Firebase:", data.privacy); // <--- THÊM DÒNG NÀY
    const diariesRef = collection(db, 'diaries');
    
    const coverUrl = (data.media && data.media.length > 0) ? data.media[0].url : "";

    const docRef = await addDoc(diariesRef, {
      userId: userId,
      media: data.media || [], 
      coverUrl: coverUrl,
      caption: data.caption || "", 
      title: data.caption ? data.caption.substring(0, 50) : "Nhật ký",
      excerpt: data.caption || "",
      location: data.location || '', 
      travelDate: data.travelDate || new Date().toISOString(),
      privacy: data.privacy || 'public', // <--- LƯU TRƯỜNG PRIVACY VÀO DATABASE
      likes: 0,
      likedBy: [],
      commentsCount: 0,
      createdAt: serverTimestamp(),
    });

    await updateDoc(docRef, { createdAt: serverTimestamp() });

    return true;
  } catch (error) {
    console.error('Lỗi tạo nhật ký:', error);
    return false;
  }
};

/**
 * Xóa Nhật ký
 * @param diaryId ID của nhật ký cần xóa
 * @returns true nếu thành công, false nếu thất bại
 */
export const deleteDiary = async (diaryId: string) => {
  try {
    await deleteDoc(doc(db, 'diaries', diaryId));
    return true;
  } catch (error) {
    console.error('Lỗi xóa nhật ký:', error);
    return false;
  }
};

// --- C. XỬ LÝ HIGHLIGHTS (ROOT COLLECTION) ---

/**
 * 6. Lấy danh sách Highlights của 1 user
 * @param userId ID của người dùng
 * @returns Mảng các Highlights
 */
export const getUserHighlights = async (userId: string) => {
  try {
    const highlightsRef = collection(db, 'highlights'); // Root collection
    const q = query(
      highlightsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Lỗi lấy highlights:', error);
    return [];
  }
};

/**
 * 7. Tạo Highlight mới
 * @param userId ID người dùng tạo
 * @param title Tên Highlight
 * @param coverUrl URL ảnh cover
 * @returns true nếu thành công, false nếu thất bại
 */
export const createHighlight = async (
  userId: string,
  title: string,
  coverUrl: string
) => {
  try {
    const highlightsRef = collection(db, 'highlights');
    
    // Tạo object story từ ảnh bìa
    const firstStory = {
        id: crypto.randomUUID(),
        src: coverUrl,
        type: 'image',
        createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(highlightsRef, {
      userId: userId,
      title: title,
      cover: coverUrl, 
      items: [firstStory], // <--- THAY ĐỔI Ở ĐÂY: Không để rỗng nữa
      createdAt: serverTimestamp(),
    });

    // Đảm bảo createdAt được set thực sự
    await updateDoc(docRef, { createdAt: serverTimestamp() });

    return true;
  } catch (error) {
    console.error('Lỗi tạo highlight:', error);
    return false;
  }
};

/**
 * Thêm một Story vào Highlight
 * @param highlightId ID của Highlight
 * @param media Object chứa url và type của Story media
 */
export const addStoryToHighlight = async (
  highlightId: string,
  media: { url: string; type: string }
) => {
  const hlRef = doc(db, 'highlights', highlightId);
  const newStory = {
    id: crypto.randomUUID(), // Tạo ID ngẫu nhiên cho Story
    src: media.url,
    type: media.type,
    createdAt: new Date().toISOString(), // Lấy thời gian tạo Story
  };

  await updateDoc(hlRef, {
    items: arrayUnion(newStory), // Đẩy story vào mảng items
  });
};

/**
 * Xóa hoàn toàn một Highlight
 * @param highlightId ID của Highlight cần xóa
 */
export const deleteHighlight = async (highlightId: string) => {
  try {
    await deleteDoc(doc(db, 'highlights', highlightId));
    return true;
  } catch (error) {
    console.error('Lỗi xóa highlight:', error);
    return false;
  }
};

/**
 * Xóa 1 story cụ thể khỏi Highlight
 * LƯU Ý: Không dùng arrayRemove(storyObject) vì object truyền từ UI rất khó khớp 100%
 * Thay vào đó xóa bằng storyId: đọc doc, filter items, ghi đè lại items
 * @param highlightId ID của Highlight
 * @param storyId ID của story cần xóa
 */
export const removeStoryFromHighlight = async (highlightId: string, storyId: string) => {
  try {
    const hlRef = doc(db, 'highlights', highlightId);
    const snap = await getDoc(hlRef);
    if (!snap.exists()) return false;
    const data: any = snap.data();
    const items: any[] = Array.isArray(data.items) ? data.items : [];

    const newItems = items.filter(item => item.id !== storyId);

    await updateDoc(hlRef, { items: newItems });
    return true;
  } catch (error) {
    console.error('Lỗi xóa story khỏi highlight:', error);
    return false;
  }
};

// --- D. XỬ LÝ TƯƠNG TÁC (LIKES & COMMENTS) ---

/**
 * Chuyển đổi trạng thái Like (thích/bỏ thích) cho một bài viết
 * @param postId ID của bài viết
 * @param userId ID của người dùng thực hiện like
 * @param isLiked Trạng thái hiện tại từ UI (vẫn giữ param nhưng sẽ verify server-side)
 */
export const toggleLikePost = async (
  postId: string,
  userId: string,
  isLiked: boolean
) => {
  try {
    const postRef = doc(db, 'posts', postId);
    const snap = await getDoc(postRef);
    if (!snap.exists()) return;

    const data: any = snap.data();
    const likedBy: string[] = Array.isArray(data.likedBy) ? data.likedBy : [];

    const userLiked = likedBy.includes(userId);

    // Nếu client nói isLiked nhưng server chưa có => do LIKE
    if (userLiked) {
      // UNLIKE (server-side decision)
      await updateDoc(postRef, {
        likes: increment(-1),
        likedBy: arrayRemove(userId),
      });
    } else {
      // LIKE
      await updateDoc(postRef, {
        likes: increment(1),
        likedBy: arrayUnion(userId),
      });
    }
  } catch (error) {
    console.error('Lỗi toggle like post:', error);
  }
};

export const toggleLike = async (
  targetId: string,
  collectionName: 'posts' | 'diaries', // <--- Thêm tham số này
  userId: string,
  isLiked: boolean
) => {
  try {
    const targetRef = doc(db, collectionName, targetId);
    const snap = await getDoc(targetRef);
    if (!snap.exists()) return;

    const data: any = snap.data();
    const likedBy: string[] = Array.isArray(data.likedBy) ? data.likedBy : [];

    const userLiked = likedBy.includes(userId);

    if (userLiked) {
      // UNLIKE
      await updateDoc(targetRef, {
        likes: increment(-1),
        likedBy: arrayRemove(userId),
      });
    } else {
      // LIKE
      await updateDoc(targetRef, {
        likes: increment(1),
        likedBy: arrayUnion(userId),
      });
    }
  } catch (error) {
    console.error(`Lỗi toggle like trên ${collectionName}:`, error);
  }
};

/**
 * Thêm bình luận vào bài viết
 * @param postId ID của bài viết
 * @param userInfo Thông tin người dùng bình luận (uid, name, avatar)
 * @param content Nội dung bình luận
 * @returns true nếu thành công, false nếu thất bại
 */
export const addComment = async (
  targetId: string,
  collectionName: 'posts' | 'diaries',
  userInfo: { uid: string; name: string; avatar: string },
  content: string,
  parentId: string | null = null
) => {
  try {
    const commentRef = collection(db, collectionName, targetId, 'comments');
    
    // 1. Lưu vào biến docRef để lấy ID
    const docRef = await addDoc(commentRef, {
      userId: userInfo.uid,
      userName: userInfo.name || "Người dùng",
      userAvatar: userInfo.avatar || "https://i.pravatar.cc/150",
      content: content,
      parentId: parentId,
      createdAt: serverTimestamp(),
    });

    const targetRef = doc(db, collectionName, targetId);
    await updateDoc(targetRef, { commentsCount: increment(1) });
    
    // 2. SỬA CHỖ NÀY: Trả về ID thật của Firebase thay vì chữ "true"
    return docRef.id; 
    
  } catch (error) {
    console.error(`Lỗi comment:`, error);
    return null; // Trả về null nếu lỗi
  }
};

/**
 * Lấy danh sách bình luận của 1 bài viết
 * @param postId ID của bài viết
 * @returns Mảng các bình luận (comment)
 */
export const getComments = async (targetId: string, collectionName: 'posts' | 'diaries') => {
  try {
    const commentRef = collection(db, collectionName, targetId, 'comments');
    const q = query(commentRef, orderBy('createdAt', 'asc')); // Cũ nhất lên đầu
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error(`Lỗi lấy comment của ${collectionName}:`, error);
    return [];
  }
};

export const getTotalPostsCount = async (userId: string): Promise<number> => {
  try {
    const q = query(collection(db, 'posts'), where('userId', '==', userId));
    // DÙNG getCountFromServer thay vì aggregate(count())
    const snapshot = await getCountFromServer(q);
    return snapshot.data().count; // Lấy giá trị count
  } catch (error) {
    console.error("Lỗi lấy tổng số Posts:", error);
    return 0;
  }
};
// 2. Lấy tổng số lượng Diaries (Nhật Ký)
export const getTotalDiariesCount = async (userId: string): Promise<number> => {
  try {
    const q = query(collection(db, 'diaries'), where('userId', '==', userId));
    const snapshot = await getCountFromServer(q);
    return snapshot.data().count;
  } catch (error) {
    console.error("Lỗi lấy tổng số Diaries:", error);
    return 0;
  }
};

export const updateHighlight = async (highlightId: string, updates: { title?: string; cover?: string }) => {
  try {
    const highlightRef = doc(db, 'highlights', highlightId);
    
    // updateDoc chỉ cập nhật các trường được truyền vào, giữ nguyên các trường khác (như items)
    await updateDoc(highlightRef, updates);
    
    return true;
  } catch (error) {
    console.error("Lỗi cập nhật highlight:", error);
    return false;
  }
};

export const updateCoverAndAddAsStory = async (
  highlightId: string,
  newCoverUrl: string,
  newTitle?: string
) => {
  try {
    const hlRef = doc(db, 'highlights', highlightId);

    // 1. Tạo object story mới từ ảnh bìa
    const newStoryItem = {
      id: crypto.randomUUID(),
      src: newCoverUrl,
      type: 'image', // Ảnh bìa luôn là ảnh
      createdAt: new Date().toISOString(),
    };

    // 2. Chuẩn bị dữ liệu update
    const updateData: any = {
      cover: newCoverUrl, // Cập nhật bìa
      items: arrayUnion(newStoryItem) // Thêm vào mảng items
    };

    // Nếu có đổi tên thì thêm vào update
    if (newTitle) {
      updateData.title = newTitle;
    }

    // 3. Thực hiện update cùng lúc
    await updateDoc(hlRef, updateData);
    return true;
  } catch (error) {
    console.error("Lỗi cập nhật bìa và thêm story:", error);
    return false;
  }
};

export const commitHighlightChanges = async (highlightId: string, updates: { title?: string; cover?: string; items?: any[] }) => {
    try {
      console.log("DEBUG: Lỗi Undefined tại object:", updates);
        const hlRef = doc(db, 'highlights', highlightId);

        // --- BƯỚC KHẮC PHỤC THÊM LỚP BẢO VỆ ---
        const validUpdates: any = {};
        for (const key in updates) {
            // @ts-ignore
            if (updates[key] !== undefined) {
                // @ts-ignore
                validUpdates[key] = updates[key];
            }
        }
        
        // Chỉ update nếu có ít nhất một trường hợp lệ
        if (Object.keys(validUpdates).length > 0) {
            await updateDoc(hlRef, validUpdates);
        }
        
        return true;
    } catch (error) {
        // ... (Giữ nguyên phần console.error)
        console.error("Lỗi commit highlight:", error); 
        return false;
    }
};
// --- E. XỬ LÝ ÂM THANH TỪ ITUNES API ---
export const searchMusicFromApple = async (keyword: string): Promise<AudioMeta[]> => {
  try {
    // Nếu keyword rỗng, mặc định tìm nhạc trẻ hot ở Việt Nam
    const searchTerm = keyword.trim() === '' ? 'nhạc hot tiktok' : keyword;
    const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&entity=song&limit=20&country=vn`);
    const data = await response.json();

    return data.results
      .filter((track: any) => track.previewUrl) // Chỉ lấy bài có link nghe thử
      .map((track: any) => ({
        source: 'itunes',
        trackId: track.trackId.toString(),
        title: track.trackName,
        artist: track.artistName,
        url: track.previewUrl,
        duration: 30, // Nhạc preview luôn là 30s
        coverUrl: track.artworkUrl100 // Ảnh bìa bài hát
      }));
  } catch (error) {
    console.error("Lỗi lấy nhạc từ Apple:", error);
    return [];
  }
};
/**
 * Hàm xử lý Follow/Unfollow thời gian thực
 * @param currentUid ID của bạn (người bấm nút)
 * @param targetUid ID của người được follow
 * @param isFollowing Trạng thái hiện tại
 */
export const toggleFollow = async (currentUid: string, targetUid: string, isFollowing: boolean) => {
  try {
    const batch = writeBatch(db);
    
    const currentUserRef = doc(db, 'users', currentUid);
    const targetUserRef = doc(db, 'users', targetUid);

    if (!isFollowing) {
      // ➕ LOGIC FOLLOW
      // 1. Cập nhật cho BẠN (Tăng số đang theo dõi, thêm ID vào mảng)
      batch.update(currentUserRef, {
        followingIds: arrayUnion(targetUid),
        "stats.following": increment(1)
      });
      // 2. Cập nhật cho ĐỐI PHƯƠNG (Tăng số người theo dõi, thêm ID của bạn vào mảng)
      batch.update(targetUserRef, {
        followerIds: arrayUnion(currentUid),
        "stats.followers": increment(1)
      });
    } else {
      // ➖ LOGIC UNFOLLOW
      batch.update(currentUserRef, {
        followingIds: arrayRemove(targetUid),
        "stats.following": increment(-1)
      });
      batch.update(targetUserRef, {
        followerIds: arrayRemove(currentUid),
        "stats.followers": increment(-1)
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    console.error("Lỗi khi toggle follow:", error);
    return false;
  }
};