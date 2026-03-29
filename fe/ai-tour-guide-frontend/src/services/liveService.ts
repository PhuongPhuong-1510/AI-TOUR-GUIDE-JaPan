// services/liveService.ts

// 1. Hàm sinh Room ID ngẫu nhiên (Ví dụ: room_user_123)
export const generateRoomId = (userId: string) => {
  const timestamp = Date.now();
  return `room_${userId}_${timestamp}`;
};

// 2. Giả lập hàm lưu thông tin phòng lên Database (Firebase)
export const createLiveRoomInDatabase = async (roomId: string, title: string, userId: string) => {
  console.log("🔥 Đang tạo phòng trên Database...");
  
  // Giả lập độ trễ mạng
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const roomData = {
    roomId: roomId,
    title: title,
    hostId: userId,
    status: "LIVE", // Quan trọng: Đánh dấu đang live
    createdAt: new Date().toISOString(),
    viewers: 0,
  };

  // Nếu dùng Firebase thật thì sẽ là: set(ref(db, 'rooms/' + roomId), roomData);
  console.log("✅ Đã lưu phòng thành công:", roomData);
  
  return roomData;
};