import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import chatRoutes from "./routes/chatRoutes.js";
import articleRoutes from "./routes/articleRoutes.js";  // ⭐ THÊM DÒNG NÀY
import { fetchLatestNews } from "./scripts/fetchNews.js"; // 👈 Import hàm vừa viết
import pool from "./config/supabase.js"; // Nhớ thêm dòng này
import arRoutes from "./routes/arRoutes.js"; // Cắm Route AR
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api", chatRoutes);

// ⭐ THÊM ROUTE ARTICLES
// app.use("/api/news", articleRoutes);

// --- Start Server ---

// cron.schedule("0 */6 * * *", () => {
//   console.log("⏰ Cron Job: Bắt đầu tự động cập nhật tin tức...");
//   fetchLatestNews();
// });
app.use("/api/ar", arRoutes);
app.listen(PORT, async () => {
  console.log(`✅ Backend đang chạy tại http://localhost:${PORT}`);
  
});
