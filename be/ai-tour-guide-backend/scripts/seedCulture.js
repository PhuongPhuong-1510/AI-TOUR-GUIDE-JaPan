import "dotenv/config";
import { db } from "../config/firebase.js";
import { collection, addDoc } from "firebase/firestore"; 
import { model } from "../config/gemini.js";

const topics = [
  { topic: "Lịch sử và ý nghĩa của Sushi", category: "Văn hóa" },
  { topic: "Văn hóa cúi chào (Ojigi) của người Nhật", category: "Văn hóa" },
  { topic: "Hướng dẫn tắm Onsen đúng cách cho người mới", category: "Văn hóa" },
  { topic: "Tại sao người Nhật luôn đi bên trái thang cuốn?", category: "Văn hóa" },
  { topic: "Lịch sử Kimono và các loại Kimono phổ biến", category: "Văn hóa" },
  { topic: "Truyền thống lễ hội Nhật Bản: Matsuri nổi tiếng", category: "Văn hóa" },
  { topic: "Nghệ thuật trà đạo và văn hóa thưởng trà", category: "Văn hóa" },
  { topic: "Kiến trúc truyền thống Nhật Bản: chùa, đền, nhà cổ", category: "Văn hóa" },
  { topic: "Samurai và võ sĩ đạo: lịch sử và ảnh hưởng", category: "Văn hóa" },
  { topic: "Văn hóa manga và anime trong đời sống hiện đại", category: "Văn hóa" },
  { topic: "Phong tục cưới hỏi và lễ trưởng thành Seijin Shiki", category: "Văn hóa" },
  { topic: "Bản sắc vùng miền qua trang phục và lễ hội địa phương", category: "Văn hóa" },
  { topic: "Nghệ thuật Ikebana – cắm hoa truyền thống Nhật Bản", category: "Văn hóa" },
  { topic: "Văn hóa ẩm thực Kaiseki – bữa ăn nhiều món tinh tế", category: "Văn hóa" },
  { topic: "Phong tục đón Tết Oshogatsu và lễ hội đầu năm", category: "Văn hóa" },
  { topic: "Hướng dẫn đi tàu điện, JR Pass, subway", category: "Cẩm nang" },
  { topic: "Cách đi từ sân bay vào trung tâm thành phố", category: "Cẩm nang" },
  { topic: "Mẹo đặt khách sạn, ryokan, hostel", category: "Cẩm nang" },
  { topic: "Những điểm tham quan nổi bật theo vùng: Tokyo, Kyoto, Osaka, Hokkaido", category: "Cẩm nang" },
  { topic: "Lịch trình 1 ngày, 2 ngày, 1 tuần cho từng thành phố", category: "Cẩm nang" },
  { topic: "Cách sử dụng thẻ IC (Suica, Pasmo) tiết kiệm thời gian", category: "Cẩm nang" },
  { topic: "Mẹo mua sắm tax-free tại Nhật Bản", category: "Cẩm nang" },
  { topic: "Cẩm nang gọi món tại nhà hàng và izakaya", category: "Cẩm nang" },
  { topic: "Kinh nghiệm tránh đông đúc và cao điểm du lịch", category: "Cẩm nang" },
  { topic: "Tips sử dụng wifi, sim, và thanh toán điện tử tại Nhật", category: "Cẩm nang" },
  { topic: "Cách mua vé tham quan, bảo tàng và công viên nhanh chóng", category: "Cẩm nang" },
  { topic: "Mẹo di chuyển tiết kiệm chi phí giữa các thành phố", category: "Cẩm nang" },
  { topic: "Kinh nghiệm chọn thời điểm du lịch, tránh mùa mưa", category: "Cẩm nang" },
  { topic: "Hướng dẫn chuẩn bị hành lý và trang phục phù hợp", category: "Cẩm nang" }
];

// Hàm delay (chờ đợi)
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Hàm xử lý từng bài (Có cơ chế thử lại)
const processTopic = async (item, retryCount = 0) => {
  try {
    console.log(`\n✍️ [Lần thử ${retryCount + 1}] Viết bài: "${item.topic}"...`);

    // 1. Gọi Gemini
    const prompt = `Viết bài blog ngắn (300 chữ) về "${item.topic}" (Du lịch Nhật Bản). 
    Giọng văn thân thiện. Định dạng Markdown. 
    Trả về JSON cấu trúc:
    {
      "title": "Tiêu đề tiếng Việt hấp dẫn",
      "content": "Nội dung bài viết...",
      "summary": "Tóm tắt ngắn dưới 50 chữ",
      "image_prompt": "English prompt for MAIN image (Close-up, detailed)",
      "drone_prompt": "English prompt for WIDE ANGLE DRONE image"
    }`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().normalize('NFC'); 
    
    // 2. Parse JSON an toàn
    let articleData;
    try {
        const cleanJson = text.replace(/```json|```/g, '').trim();
        articleData = JSON.parse(cleanJson);
    } catch (e) {
        throw new Error("Lỗi cú pháp JSON từ Gemini");
    }

    // 3. Tạo Link Ảnh
    const seed1 = Math.floor(Math.random() * 100000) + Date.now();
    const seed2 = Math.floor(Math.random() * 100000) + Date.now();
    
    // Lấy keyword ngắn gọn để tránh lỗi URL quá dài
    const imgPrompt = (articleData.image_prompt || item.topic).substring(0, 150);
    const dronePrompt = (articleData.drone_prompt || item.topic).substring(0, 150);

    const mainImage = `https://image.pollinations.ai/prompt/${encodeURIComponent(imgPrompt)}?width=800&height=600&nologo=true&model=flux&seed=${seed1}`;
    const droneImage = `https://image.pollinations.ai/prompt/${encodeURIComponent(dronePrompt)}?width=800&height=600&nologo=true&model=flux&seed=${seed2}`;

    // 4. Lưu Firestore
    await addDoc(collection(db, "articles"), {
      title: articleData.title,
      content: articleData.content,
      summary: articleData.summary,
      category: item.category,
      image: mainImage,
      gallery: [droneImage],
      createdAt: new Date()
    });

    console.log(`✅ Đã lưu thành công: ${articleData.title}`);
    return true; // Báo hiệu thành công

  } catch (error) {
    // 🔥 QUAN TRỌNG: Xử lý lỗi 429
    if (error.message.includes("429") || error.message.includes("Quota")) {
        const waitTime = 60; // Giây
        console.warn(`🛑 BỊ GOOGLE CHẶN (429)! Đang ngủ ${waitTime} giây rồi thử lại...`);
        
        await delay(waitTime * 1000); // Ngủ 60s
        
        // Gọi lại chính hàm này (Đệ quy) để thử lại
        return processTopic(item, retryCount + 1);
    } else {
        console.error(`❌ Lỗi khác (Bỏ qua bài này):`, error.message);
        return false; // Bỏ qua
    }
  }
};

const run = async () => {
  console.log("🚀 Bắt đầu seed dữ liệu (Chế độ An Toàn)...");
  
  for (const item of topics) {
    // Chạy hàm xử lý, hàm này sẽ tự thử lại nếu lỗi
    await processTopic(item);

    // Sau mỗi bài thành công, nghỉ 10 giây để giữ an toàn
    console.log("☕ Nghỉ 10 giây trước khi qua bài mới...");
    await delay(10000); 
  }
  
  console.log("🎉 Hoàn tất tất cả!");
};

run();