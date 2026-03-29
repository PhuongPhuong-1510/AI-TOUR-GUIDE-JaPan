import "dotenv/config";
import Parser from "rss-parser";
import { db } from "../config/firebase.js";
import { collection, addDoc, query, where, getDocs } from "firebase/firestore";
import { model } from "../config/gemini.js";
import ytSearch from "yt-search";

const parser = new Parser({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
  }
});

const RSS_FEEDS = [
  { url: "https://japantoday.com/feed", source: "Japan Today" },
  { url: "https://english.kyodonews.net/rss/news.xml", source: "Kyodo News" },
  { url: "https://soranews24.com/feed/", source: "SoraNews24" }
];

const FALLBACK_VIDEO = "https://cdn.coverr.co/videos/coverr-walking-in-tokyo-at-night-4677/1080p.mp4";
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Hàm tạo Seed dựa trên thời gian thực + số ngẫu nhiên
 * Giúp đảm bảo không bao giờ bị trùng lặp, khắc phục lỗi trùng ảnh.
 */
const generateRandomSeed = () => {
    return Math.floor(Math.random() * 1000000) + Date.now();
};

// 1. Hàm kiểm tra trùng lặp
const isArticleExists = async (link) => {
  const q = query(collection(db, "articles"), where("originalLink", "==", link));
  const snapshot = await getDocs(q);
  return !snapshot.empty;
};

// 2. Hàm tìm Video YouTube
const findNewsVideo = async (title, keyword) => {
  try {
    const searchTerm = `${keyword || title} Japan news`;
    const r = await ytSearch(searchTerm);
    // Chọn video dài hơn 30 giây
    const video = r.videos.find(v => v.seconds > 30); 
    return video ? video.url : null;
  } catch (e) {
    return null;
  }
};

// 3. Xử lý từng bài tin
const processFeedItem = async (item, sourceName) => {
  try {
    // 🔥 BƯỚC KIỂM TRA: Nếu đã có tin này trong DB -> DỪNG NGAY
    if (await isArticleExists(item.link)) {
      return; 
    }

    console.log(`🆕 Phát hiện tin mới: ${item.title.substring(0, 40)}...`);

    const prompt = `
    Tin tức: "${item.title}" (${sourceName}).
    Snippet: "${item.contentSnippet || ''}"

    Phân tích nội dung tin tức này. Nhiệm vụ của bạn là tạo ra MỘT MÔ TẢ HÌNH ẢNH (image_keyword) VÀ DRONE VIEW (drone_keyword) TIẾNG ANH RẤT CỤ THỂ, ĐỘC ĐÁO, CÓ TÍNH NGHỆ THUẬT CAO.
    
    Yêu cầu ảnh:
    - KHÔNG dùng từ chung chung.
    - PHẢI chứa màu sắc, ánh sáng, vật thể cụ thể (ví dụ: 'Neon blue lights', 'Red umbrella', 'Rainy street').
    
    Trả về JSON:
    {
      "title": "Tiêu đề tiếng Việt hấp dẫn, giật gân",
      "expanded_content": "Nội dung chi tiết Markdown 250 chữ...",
      "summary": "Tóm tắt ngắn",
      "category": "Tin tức",
      "image_keyword": "A unique, highly detailed, specific English visual description. Include artistic style (e.g., 'Cinematic lighting, 8k, photorealistic').",
      "drone_keyword": "A unique and detailed English description for a drone view image, high-angle shot.",
      "video_search_keyword": "Short English keyword for Youtube search"
    }`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().normalize('NFC');
    
    // --- Xử lý JSON ---
    const cleanJson = text.replace(/```json|```/g, '').trim();
    const data = JSON.parse(cleanJson);

    // ✅ SỬA LỖI: Tạo Seed TRƯỚC khi sử dụng
    // Dùng Date.now() để seed luôn thay đổi theo thời gian
    const uniqueSeed1 = generateRandomSeed();
    const uniqueSeed2 = generateRandomSeed();

    // Debug Log (Lúc này biến seed đã có giá trị nên không bị lỗi nữa)
    console.log("📝 Keyword ảnh:", data.image_keyword.substring(0, 50) + "..."); 
    console.log("🔢 Seed bài này:", uniqueSeed1);

    // ✅ Tạo URL ảnh với Seed mới
    const mainImage = `https://image.pollinations.ai/prompt/${encodeURIComponent(data.image_keyword)}?width=800&height=600&nologo=true&model=flux&seed=${uniqueSeed1}`;
    const droneImage = `https://image.pollinations.ai/prompt/${encodeURIComponent(data.drone_keyword)}?width=800&height=600&nologo=true&model=flux&seed=${uniqueSeed2}`;

    console.log("📸 Link ảnh tạo ra (Click để test):", mainImage);
    // Tìm video
    const youtubeLink = await findNewsVideo(data.title, data.video_search_keyword);

    // Lưu vào DB
    await addDoc(collection(db, "articles"), {
      title: data.title,
      content: `${data.expanded_content}\n\n> *Nguồn tham khảo: ${sourceName}*`, 
      summary: data.summary,
      category: data.category,
      image: mainImage,        
      gallery: [droneImage],
      videoUrl: youtubeLink || FALLBACK_VIDEO,
      videoThumbnail: mainImage,
      originalLink: item.link,
      source: sourceName,
      createdAt: new Date(),
      isNews: true
    });

    console.log(`✅ Đã thêm: ${data.title}`);

  } catch (error) {
    console.error(`❌ Lỗi xử lý bài:`, error.message);
  }
};

export const fetchLatestNews = async () => {
  console.log("🚀 Bắt đầu kiểm tra tin mới...");
  
  for (const feed of RSS_FEEDS) {
    try {
      const feedData = await parser.parseURL(feed.url);
      console.log(`\n📡 Đang quét nguồn: ${feed.source}`);
      
      // Kiểm tra 5 bài mới nhất
      const latestItems = feedData.items.slice(0, 5); 

      for (const item of latestItems) {
        await processFeedItem(item, feed.source);
        // Delay 3s để tránh spam API
        await delay(3000); 
      }
    } catch (err) {
      console.error(`❌ Lỗi nguồn ${feed.source}:`, err.message);
    }
  }
  
  console.log("\n🎉 Hoàn tất kiểm tra!");
};