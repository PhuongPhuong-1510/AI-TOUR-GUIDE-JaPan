import "dotenv/config";
import { db } from "../config/firebase.js";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore";
import { model } from "../config/gemini.js";
import ytSearch from "yt-search";

// 👇 BẠN NHẬP DANH SÁCH BÀI CẦN THÊM TẠI ĐÂY (Sửa thoải mái)
const NEW_ARTICLES = [
  { topic: "Lễ hội pháo hoa sông Sumida", category: "Văn hóa" },
  { topic: "Kinh nghiệm leo núi Phú Sĩ cho người mới", category: "Cẩm nang" },
  { topic: "Universal Studios Japan", category: "Trải nghiệm" }
];

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 1. Kiểm tra xem bài này đã có chưa (Tránh thêm trùng)
const checkExists = async (title) => {
  const q = query(collection(db, "articles"), where("title", "==", title));
  const snapshot = await getDocs(q);
  return !snapshot.empty;
};

// 2. Hàm tìm Video thông minh (Tùy theo category)
const findSmartVideo = async (title, category) => {
  try {
    let searchTerm = `${title} Japan`;
    if (category === "Trải nghiệm") searchTerm += " vlog 4k";
    else if (category === "Văn hóa") searchTerm += " culture documentary";
    else searchTerm += " guide";

    const r = await ytSearch(searchTerm);
    const video = r.videos.find(v => v.seconds > 60);
    return video ? video.url : "https://cdn.coverr.co/videos/coverr-walking-in-tokyo-at-night-4677/1080p.mp4";
  } catch (e) {
    return null;
  }
};

const processArticle = async ({ topic, category }) => {
  try {
    console.log(`✍️ Đang soạn thảo: "${topic}" (${category})...`);

    // Tùy chỉnh Prompt dựa trên Category để nội dung chuẩn nhất
    let promptContext = "";
    if (category === "Trải nghiệm") {
      promptContext = `viết review địa điểm du lịch, bao gồm vị trí, cách đi, trải nghiệm thực tế.`;
    } else {
      promptContext = `viết bài chia sẻ kiến thức văn hóa hoặc cẩm nang hướng dẫn chi tiết.`;
    }

    const prompt = `
    Viết bài về chủ đề: "${topic}" (Nhật Bản).
    Yêu cầu: ${promptContext}
    Giọng văn: Thân thiện, hấp dẫn. Format Markdown.
    Trả về JSON:
    {
      "title": "Tiêu đề bài viết (Tiếng Việt)",
      "content": "Nội dung chi tiết (Markdown, >300 chữ)...",
      "summary": "Tóm tắt ngắn (<50 chữ)",
      "location": "Địa điểm (nếu là Trải nghiệm, không thì để trống)",
      "image_keyword": "English keyword for Main Image (Noun)",
      "drone_keyword": "English keyword for Drone View (Landscape)"
    }`;

    const result = await model.generateContent(prompt);
    const cleanJson = result.response.text().replace(/```json|```/g, '').trim();
    const data = JSON.parse(cleanJson);

    // Kiểm tra trùng lặp lần cuối
    if (await checkExists(data.title)) {
      console.log(`⚠️ Bài "${data.title}" đã tồn tại. Bỏ qua.`);
      return;
    }

    // Tạo ảnh (Main + Drone)
    const seed1 = Math.floor(Math.random() * 10000);
    const mainImage = `https://image.pollinations.ai/prompt/${encodeURIComponent(data.image_keyword)}?width=800&height=600&nologo=true&model=flux&seed=${seed1}`;
    
    const seed2 = Math.floor(Math.random() * 10000);
    const droneImage = `https://image.pollinations.ai/prompt/${encodeURIComponent(data.drone_keyword)}?width=800&height=600&nologo=true&model=flux&seed=${seed2}`;

    // Tìm Video
    const videoLink = await findSmartVideo(data.title, category);

    // Lưu vào DB
    await addDoc(collection(db, "articles"), {
      ...data,
      category: category,
      image: mainImage,
      gallery: [droneImage],
      videoUrl: videoLink,
      videoThumbnail: mainImage,
      createdAt: new Date(),
      views: 0
    });

    console.log(`✅ Đã thêm thành công: ${data.title}`);
    console.log(`   📺 Video: ${videoLink}`);

  } catch (error) {
    console.error(`❌ Lỗi bài "${topic}":`, error.message);
  }
};

const run = async () => {
  console.log("🚀 Bắt đầu thêm bài viết mới...");
  
  for (const item of NEW_ARTICLES) {
    await processArticle(item);
    await delay(3000); // Nghỉ 3s để tránh spam API
  }
  
  console.log("🎉 Hoàn tất!");
};

run();
// ```

// ---

// ### Hướng dẫn sử dụng (Quy trình làm việc chuẩn)

// Sau này, mỗi khi bạn muốn thêm 1, 2, hay 10 bài viết mới, bạn làm như sau:

// 1.  **Mở file** `backend/scripts/addArticles.js`.
// 2.  **Sửa mảng `NEW_ARTICLES`** ở đầu file. Nhập những chủ đề bạn muốn thêm vào.
//     Ví dụ:
//     ```javascript
//     const NEW_ARTICLES = [
//       { topic: "Cách mua vé tàu Shinkansen giá rẻ", category: "Cẩm nang" },
//       { topic: "Review phố cổ Takayama", category: "Trải nghiệm" }
//     ];
//     ```
// 3.  **Chạy lệnh:**
//     ```bash
//     node backend/scripts/addArticles.js