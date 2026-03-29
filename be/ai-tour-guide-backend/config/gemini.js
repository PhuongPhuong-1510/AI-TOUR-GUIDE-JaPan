import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  throw new Error("Lỗi: GEMINI_API_KEY chưa được thiết lập trong .env");
}

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Cấu hình và export model
export const model = genAI.getGenerativeModel({
  // Lưu ý: Kiểm tra lại tên model chính xác (ví dụ: gemini-1.5-flash)
  model: "gemini-2.5-flash", 
  generationConfig: {
    temperature: 0.75,
    topP: 0.9,
  },
});