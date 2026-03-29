import "dotenv/config";
import { db } from "../config/firebase.js";
import { collection, getDocs, updateDoc } from "firebase/firestore";
import ytSearch from "yt-search";

// Video dự phòng
const backupVideos = [
  "https://cdn.coverr.co/videos/coverr-walking-in-tokyo-at-night-4677/1080p.mp4",
  "https://cdn.coverr.co/videos/coverr-mt-fuji-in-japan-5336/1080p.mp4",
];

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Hàm tìm video thông minh theo từng loại bài
const findSmartVideo = async (title, category) => {
  try {
    let searchTerm = "";
    
    // Tùy chỉnh từ khóa tìm kiếm theo Category để video chuẩn hơn
    if (category === "Tin tức") {
      // Tin tức: Tìm bản tin
      const shortTitle = title.split(':').pop().trim().substring(0, 50);
      searchTerm = `${shortTitle} Japan news`;
    } else if (category === "Trải nghiệm") {
      // Trải nghiệm: Tìm Vlog đẹp 4K
      searchTerm = `${title} Japan travel vlog 4k`;
    } else if (category === "Văn hóa") {
      // Văn hóa: Tìm video giải thích văn hóa
      searchTerm = `${title} Japan culture explained`;
    } else {
      // Cẩm nang / Khác: Tìm hướng dẫn
      searchTerm = `${title} Japan guide`;
    }

    console.log(`   🔍 Tìm (${category}): "${searchTerm}"...`);
    
    const r = await ytSearch(searchTerm);
    
    // Lấy video đầu tiên dài hơn 30 giây
    const video = r.videos.find(v => v.seconds > 30);
    
    return video ? video.url : null;
  } catch (e) {
    console.error("   ❌ Lỗi Youtube:", e.message);
    return null;
  }
};

const updateAllDatabaseVideos = async () => {
  console.log("🚀 Bắt đầu rà soát TOÀN BỘ Database để bổ sung Video...");

  try {
    // 1. Lấy tất cả bài viết (Không lọc category)
    const colRef = collection(db, "articles");
    const snapshot = await getDocs(colRef);

    if (snapshot.empty) {
      console.log("✅ Database trống không.");
      return;
    }

    console.log(`📦 Tổng cộng: ${snapshot.size} bài viết. Đang kiểm tra...`);

    let updatedCount = 0;
    
    for (const docSnapshot of snapshot.docs) {
      const data = docSnapshot.data();
      
      // 2. CHỈ CẬP NHẬT BÀI CHƯA CÓ VIDEO
      if (data.videoUrl && data.videoUrl.length > 10) {
        // console.log(`   ⏭️ Bỏ qua: ${data.title} (Đã có video)`);
        continue;
      }

      console.log(`👉 Đang xử lý bài thiếu video: "${data.title}"...`);

      // 3. Tìm video phù hợp
      let videoLink = await findSmartVideo(data.title, data.category);

      if (!videoLink) {
        videoLink = backupVideos[Math.floor(Math.random() * backupVideos.length)];
      }

      // 4. Cập nhật Database
      await updateDoc(docSnapshot.ref, {
        videoUrl: videoLink,
        videoThumbnail: data.image, // Dùng ảnh bìa làm thumbnail
        updatedAt: new Date()
      });

      console.log(`   ✅ Đã thêm video: ${videoLink}`);
      updatedCount++;
      
      // Nghỉ 2 giây để YouTube không chặn
      await delay(2000);
    }

    console.log(`\n🎉 HOÀN TẤT! Đã bổ sung video cho ${updatedCount} bài viết còn thiếu.`);

  } catch (error) {
    console.error("❌ Lỗi:", error);
  }
};

updateAllDatabaseVideos();