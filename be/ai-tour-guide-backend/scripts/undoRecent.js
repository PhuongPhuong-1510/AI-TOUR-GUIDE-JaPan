import "dotenv/config";
import { db } from "../config/firebase.js";
import { collection, getDocs, deleteDoc, query, where } from "firebase/firestore";

const undoRecentUpdates = async () => {
  console.log("🔥 Đang quét tìm các bài tin tức bị lỗi vừa tạo...");

  try {
    // 1. Xác định mốc thời gian (3 tiếng trước)
    // Để chắc chắn xóa được các bài "2 giờ trước", ta lấy mốc rộng hơn là 3 tiếng
    const timeThreshold = new Date(Date.now() - 3 * 60 * 60 * 1000); 

    // 2. Lấy tất cả bài viết (Chúng ta sẽ lọc bằng JS để tránh lỗi Index của Firebase)
    const colRef = collection(db, "articles");
    const snapshot = await getDocs(colRef);

    if (snapshot.empty) {
      console.log("✅ Database trống, không có gì để xóa.");
      return;
    }

    let count = 0;
    const batchPromises = [];

    // 3. Duyệt và lọc
    for (const doc of snapshot.docs) {
      const data = doc.data();
      
      // Chuyển đổi createdAt từ Firestore Timestamp sang Date JS
      const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);

      // ĐIỀU KIỆN XÓA:
      // - Là Tin tức (isNews == true)
      // - VÀ Được tạo sau mốc thời gian (Mới hơn 3 tiếng trước)
      if (data.isNews === true && createdAt > timeThreshold) {
        console.log(`🗑️ Đang xóa: [${data.title}] (Tạo lúc: ${createdAt.toLocaleTimeString()})`);
        
        // Thêm lệnh xóa vào danh sách chờ
        batchPromises.push(deleteDoc(doc.ref));
        count++;
      }
    }

    // 4. Thực thi xóa
    if (count > 0) {
      await Promise.all(batchPromises);
      console.log(`\n🎉 Đã xóa thành công ${count} bài viết bị lỗi vừa tạo!`);
    } else {
      console.log("\n✅ Không tìm thấy bài viết tin tức nào mới tạo trong 3 giờ qua.");
    }

  } catch (error) {
    console.error("❌ Lỗi:", error);
  }
};

undoRecentUpdates();

