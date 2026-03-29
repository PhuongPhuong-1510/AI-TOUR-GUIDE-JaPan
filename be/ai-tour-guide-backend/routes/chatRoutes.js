import express from "express";
import { streamChat,translateSocialMessage } from "../controllers/chatController.js";

const router = express.Router();

// Định nghĩa method POST cho đường dẫn gốc của route này
router.post("/gemini", streamChat);
router.post("/translate-social", translateSocialMessage);
export default router;