import { doc, updateDoc, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

// Định nghĩa kiểu dữ liệu User để dùng chung (Optional but recommended)
export interface UserProfileData {
  fullName?: string;
  username?: string;
  bio?: string;
  city?: string;
  website?: string;
  photoURL?: string;
  coverPhotoURL?: string;
  createdAt?: any;
  followerIds: string[];  
  followingIds: string[];
  stats?: {
    posts: number;
    followers: number;
    following: number;
  };
  isProfilePrivate?: boolean;
  [key: string]: any;
  language: 'vi' | 'ja';
}

/**
 * Hàm cập nhật thông tin profile người dùng
 * @param userId - ID của user
 * @param data - Object chứa các trường cần update
 */
export const updateUserProfile = async (userId: string, data: Partial<UserProfileData>) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, data);
    return true;
  } catch (error) {
    console.error("Error updating profile:", error);
    throw error;
  }
};

/**
 * Hàm lấy dữ liệu user (Một lần - One-time fetch)
 * Dùng khi bạn chỉ cần lấy data 1 lần mà không cần nghe thay đổi liên tục
 */
export const getUserData = async (userId: string): Promise<UserProfileData | null> => {
  try {
    const userRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserProfileData;
    }
    return null;
  } catch (error) {
    console.error("Error fetching user data:", error);
    return null;
  }
};

/**
 * Hàm lắng nghe dữ liệu user thay đổi theo thời gian thực (Realtime)
 * Dùng cho ProfilePage để khi sửa xong là thấy ngay lập tức
 */
export const subscribeToUserProfile = (userId: string, onUpdate: (data: UserProfileData | null) => void) => {
  const userRef = doc(db, 'users', userId);
  
  // Trả về hàm unsubscribe để cleanup khi component unmount
  return onSnapshot(userRef, (docSnap) => {
    if (docSnap.exists()) {
      onUpdate(docSnap.data() as UserProfileData);
    } else {
      onUpdate(null);
    }
  }, (error) => {
    console.error("Error subscribing to user profile:", error);
  });
};