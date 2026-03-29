// src/services/chatService.ts
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase'; // Đảm bảo đường dẫn tới file config firebase đúng

// ========================================================
// 1. TÌM HOẶC TẠO PHÒNG CHAT
// ========================================================
export const getOrCreateChat = async (currentUserId: string, otherUserId: string) => {
  const chatsRef = collection(db, 'chats');
  
  // Tìm các chat mà mình đang tham gia
  const q = query(chatsRef, where('participants', 'array-contains', currentUserId));
  const snapshot = await getDocs(q);
  
  // Lọc thủ công kết quả để tìm phòng chat có chứa ID người kia
  const existingChat = snapshot.docs.find(document => 
    document.data().participants.includes(otherUserId)
  );

  if (existingChat) {
    return existingChat.id;
  } else {
    const newChatRef = await addDoc(chatsRef, {
      participants: [currentUserId, otherUserId],
      lastMessage: "Bắt đầu cuộc trò chuyện 👋",
      lastMessageTime: serverTimestamp(),
      createdAt: serverTimestamp()
    });
    return newChatRef.id;
  }
};

// ========================================================
// 2. GỬI TIN NHẮN (CÓ AUTO-TRANSLATE 2 CHIỀU)
// ========================================================
export const sendSocialMessage = async (
  
  chatId: string, 
  currentUser: any, 
  text: string, 
  receiverLang: string
) => {
  console.log("✅ sendSocialMessage called");
  // Tạo ID chống trùng ngẫu nhiên (Idempotency)
  const clientMsgId = typeof crypto !== 'undefined' && crypto.randomUUID 
    ? crypto.randomUUID() 
    : Date.now().toString();

  // Lấy ngôn ngữ của người gửi (Mặc định là 'vi' nếu không có)
  const sourceLang = currentUser.language || 'vi';

  const sentAtMs = Date.now();

  // BƯỚC 1: LƯU VÀO FIREBASE (UI sẽ hiển thị tin nhắn ngay lập tức)
  const messagesRef = collection(db, 'chats', chatId, 'messages');
  const docRef = await addDoc(messagesRef, {
    text: text,
    senderId: currentUser.uid,
    clientMsgId: clientMsgId,
    sourceLang: sourceLang,
    targetLang: receiverLang,
    translateStatus: 'pending', // Cờ báo cho UI hiện "✨ Đang dịch..."
    translateAttempts: 0,
    type: 'text',
    createdAt: serverTimestamp(),
    sentAtMs, // ✅ đo end-to-end
  });

  // BƯỚC 2: CẬP NHẬT THÔNG TIN PHÒNG CHAT (Để cập nhật danh sách chat bên ngoài)
  const chatRef = doc(db, 'chats', chatId);
  await updateDoc(chatRef, {
    lastMessage: text,
    lastMessageTime: serverTimestamp(),
    lastSenderId: currentUser.uid,
    lastMessageType: 'text', // <--- THÊM DÒNG NÀY ĐỂ ĐÈ LÊN TRẠNG THÁI 'call' CŨ
    lastCallId: null
  }).catch(err => console.error("Lỗi cập nhật lastMessage:", err));

 // BƯỚC 3: GIAO VIỆC CHO BACKEND DỊCH (Fire-and-Forget)
console.log("👉 [DEBUG 1] Chuẩn bị gọi Backend dịch thuật...");
console.log("Dữ liệu gửi đi:", { chatId, messageId: docRef.id, text, sourceLang, targetLang: receiverLang, clientMsgId });

fetch("http://localhost:5000/api/translate-social", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    chatId: chatId,
    messageId: docRef.id,
    text: text,
    sourceLang: sourceLang,
    targetLang: receiverLang,
    clientMsgId: clientMsgId
  })
})
  .then((response) => {
    console.log("👉 [DEBUG 2] Kết quả từ Backend:", response.status);
  })
  .catch(async (err) => {
    console.error("❌ [LỖI FETCH TỚI BACKEND]:", err);
    await updateDoc(docRef, {
      translateStatus: "failed",
      translateError: "network_timeout",
      translateAttempts: 1
    });
  });
};