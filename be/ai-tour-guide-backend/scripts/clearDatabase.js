import "dotenv/config";
import { db } from "../config/firebase.js";
import { collection, getDocs, deleteDoc } from "firebase/firestore";

const clearDatabase = async () => {
  try {
    console.log("🔥 Đang kết nối tới Firestore...");
    const colRef = collection(db, "articles");
    const snapshot = await getDocs(colRef);

    if (snapshot.empty) {
      console.log("✅ Database đã sạch bong, không có gì để xóa.");
      return;
    }

    console.log(`Bắt đầu xóa ${snapshot.size} bài viết...`);

    let count = 0;
    // Dùng vòng lặp xóa từng cái để đảm bảo an toàn và hiển thị tiến độ
    for (const doc of snapshot.docs) {
      await deleteDoc(doc.ref);
      count++;
      // In ra tiến độ trên cùng 1 dòng
      process.stdout.write(`\r🗑️ Đã xóa: ${count}/${snapshot.size} document(s)`);
    }

    console.log("\n\n🎉 XÓA THÀNH CÔNG! Database collection 'articles' đã trống.");
  } catch (error) {
    console.error("❌ Có lỗi xảy ra:", error);
  }
};

clearDatabase();