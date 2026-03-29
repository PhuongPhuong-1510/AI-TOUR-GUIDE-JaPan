import "dotenv/config";
import { db } from "../config/firebase.js";
import { collection, addDoc, getDocs, deleteDoc, query, where } from "firebase/firestore";
import { model } from "../config/gemini.js";

// 1. Danh sách địa danh CỤ THỂ
const landmarks = [
  "Fushimi Inari Taisha", 
  "Kinkaku-ji",           
  "Shibuya Crossing",     
  "Dotonbori Osaka",      
  "Mount Fuji",           
  "Arashiyama Bamboo Grove", 
  "Himeji Castle",        
  "Nara Park Deer",       
  "Itsukushima Shrine",   
  "Shirakawa-go",         
  "Tokyo Tower",          
  "Akihabara Electric Town" 
];

// Hàm Delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Hàm lấy ảnh XỊN từ Unsplash (Khổ dọc - Portrait) cho Card
const getRealLandmarkImage = async (query) => {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  // Fallback nếu không có key hoặc lỗi
  const fallback = `https://loremflickr.com/600/800/${encodeURIComponent(query).replace(/ /g, ',')}/all`;
  
  if (!accessKey) return fallback;

  try {
    const url = `https://api.unsplash.com/photos/random?query=${encodeURIComponent(query)}&orientation=portrait&client_id=${accessKey}`;
    const response = await fetch(url);
    
    if (response.status === 403) {
        console.warn("⚠️ Unsplash hết lượt (403). Dùng ảnh fallback.");
        return fallback;
    }
    
    const data = await response.json();
    return data.urls?.regular || fallback;
  } catch (error) {
    console.warn(`⚠️ Lỗi lấy ảnh Unsplash: ${error.message}`);
    return fallback;
  }
};

const seedExperiences = async () => {
  console.log("🚀 Bắt đầu tạo dữ liệu 'Trải nghiệm' (Kèm ảnh Drone View)...");

  // 1. Xóa dữ liệu cũ
  const q = query(collection(db, "articles"), where("category", "==", "Trải nghiệm"));
  const snapshot = await getDocs(q);
  if (!snapshot.empty) {
    console.log(`🗑️ Đang xóa ${snapshot.size} bài cũ...`);
    for (const doc of snapshot.docs) await deleteDoc(doc.ref);
  }

  // 2. Chạy vòng lặp tạo mới
  for (const place of landmarks) {
    console.log(`\n📍 Đang xử lý: ${place}...`);

    try {
      // B1: Lấy ảnh thật (Portrait) cho Card chính
      const mainImageUrl = await getRealLandmarkImage(place);

      // B2: Nhờ Gemini viết review + Lấy keyword tiếng Anh cho Flycam
      const prompt = `
      Viết bài review du lịch ngắn (200 chữ) về: "${place}" (Nhật Bản).
      - Giọng văn: Travel Blogger chuyên nghiệp.
      - Định dạng: Markdown.
      - Trả về JSON:
      {
        "title": "Tiêu đề tiếng Việt hấp dẫn",
        "summary": "Slogan ngắn dưới 20 chữ",
        "content": "Nội dung review chi tiết...",
        "location": "Địa chỉ ngắn gọn (VD: Kyoto, Nhật Bản)",
        
        // 👇 QUAN TRỌNG: Thêm dòng này để vẽ ảnh Drone
        "drone_keyword": "English keyword for wide angle drone shot (e.g. 'Aerial view of Fushimi Inari, wide angle')"
      }`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().normalize('NFC');
      const cleanJson = text.replace(/```json|```/g, '').trim();
      const data = JSON.parse(cleanJson);

      // B3: Tạo ảnh Drone (Góc rộng) bằng AI - Để dùng cho phần "Góc nhìn từ xa"
      const dronePrompt = encodeURIComponent(data.drone_keyword || `${place} landscape drone view`);
      const seed = Math.floor(Math.random() * 1000);
      const droneImage = `https://image.pollinations.ai/prompt/${dronePrompt}?width=600&height=400&nologo=true&model=flux&seed=${seed}`;

      // B4: Lưu vào DB
      await addDoc(collection(db, "articles"), {
        title: data.title,
        content: data.content,
        summary: data.summary,
        location: data.location,
        category: "Trải nghiệm",
        
        image: mainImageUrl,      // Ảnh chính (Dọc) - Unsplash/LoremFlickr
        gallery: [droneImage],    // 👇 MẢNG GALLERY CHỨA ẢNH DRONE (Ngang)
        
        createdAt: new Date(),
        views: Math.floor(Math.random() * 5000)
      });

      console.log(`✅ Đã xong: ${data.title}`);

      // B5: Nghỉ 3 giây
      await delay(3000);

    } catch (error) {
      console.error(`❌ Lỗi ${place}:`, error.message);
    }
  }

  console.log("\n🎉 Hoàn tất bộ sưu tập Trải nghiệm!");
};

seedExperiences();