// import express from "express";
// import { model } from "../config/gemini.js";

// const router = express.Router();

// router.post('/', async (req, res) => {
//     try {
//         const { destination } = req.body;
//         const prompt = `Lập lịch trình du lịch 1 ngày tại ${destination}, ngắn gọn, dùng nhiều emoji.`;
        
//         const result = await model.generateContent(prompt);
//         const response = await result.response;
//         const text = response.text();
        
//         res.json({ plan: text });
//     } catch (error) {
//         console.error("Lỗi Plan:", error);
//         res.status(500).json({ error: "Không tạo được lịch trình" });
//     }
// });

// export default router;