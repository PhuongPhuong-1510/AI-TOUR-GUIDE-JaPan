import { model } from "../config/gemini.js"; // Import model từ configz
import { db , FieldValue } from "../config/firebase.js";

export const streamChat = async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return res.status(400).json({ outputText: "Lỗi: Vui lòng nhập nội dung câu hỏi." });
    }

    // === BẮT ĐẦU LOGIC STREAM ===
    const result = await model.generateContentStream(prompt);

    // Thiết lập Header cho stream
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    for await (const chunk of result.stream) {
      const chunkText = chunk.text ? chunk.text() : undefined;
      if (typeof chunkText === 'string' && chunkText.length > 0) {
        res.write(chunkText);
      }
    }

    res.end();

  } catch (err) {
    console.error("Lỗi tại chatController:", err);
    // Chỉ gửi header status nếu chưa gửi data nào
    if (!res.headersSent) {
        res.status(500).json({ error: `Lỗi Máy Chủ: ${err.message}` });
    } else {
        res.end(); // Kết thúc stream nếu đã lỡ gửi một phần
    }
  }
};
const localCache = {
  "vi-ja": { "ok": "了解", "haha": "笑", "vâng": "はい", "cảm ơn": "ありがとう", "chào": "こんにちは" },
  "ja-vi": { "ok": "ok", "笑": "haha", "はい": "vâng", "ありがとう": "cảm ơn", "こんにちは": "chào" }
};

const isOnlyEmojisOrSpecial = (text) => {
  // Nếu KHÔNG có bất kỳ ký tự chữ hoặc số nào (Unicode), thì coi là emoji/ký tự đặc biệt
  return !/[\p{L}\p{N}]/u.test(text);
};
const sanitizeAIOutput = (text) => {
    let clean = text.trim();
    // VÁ LỖI 4: Bỏ markdown block (```...```)
    clean = clean.replace(/```[\s\S]*?```/g, ''); 
    if (clean.startsWith('"') && clean.endsWith('"')) clean = clean.slice(1, -1);
    clean = clean.replace(/^(Translation|Bản dịch|Translated|翻訳):/i, '').trim();
    return clean;
};

export const translateSocialMessage = async (req, res) => {
  console.log("✅ [TRANSLATE] HIT /translate-social", req.body);

  const t0 = Date.now(); // ✅ bắt đầu tính tổng thời gian backend

  const { chatId, messageId, text, sourceLang, targetLang, clientMsgId, forceRetry } = req.body;

  res.status(200).json({ success: true }); // Progressive Delivery

  try {
    const messageRef = db.collection('chats').doc(chatId).collection('messages').doc(messageId);

    // ✅ dấu vết backend đã nhận + thời điểm bắt đầu
    await messageRef.update({
      backendSeenAt: FieldValue.serverTimestamp(),
      backendStartMs: t0, // (optional) lưu ms để debug
    });

    const msgSnap = await messageRef.get();
    console.log("[TRANSLATE] chatId:", chatId, "messageId:", messageId, "exists:", msgSnap.exists);

    if (!msgSnap.exists) return;
    const msgData = msgSnap.data();

    // --- idempotency giữ nguyên ---
    if (!forceRetry) {
      if (msgData.clientMsgId && msgData.clientMsgId !== clientMsgId) return;
      if (msgData.translateStatus === 'done' || msgData.translateStatus === 'skipped') return;
      if (msgData.translations && msgData.translations[targetLang]) {
        await messageRef.update({ translateStatus: 'done' });
        return;
      }
    }

    // --- skip emoji / same lang giữ nguyên ---
    if (sourceLang === targetLang || isOnlyEmojisOrSpecial(text)) {
      await messageRef.update({
        [`translations.${targetLang}`]: text,
        translateStatus: 'done',
        backendTotalMs: Date.now() - t0,
        translatedAt: FieldValue.serverTimestamp(),
      });
      console.log("⏱️ [TRANSLATE] skipped, backendTotalMs =", Date.now() - t0);
      return;
    }

    // --- cache giữ nguyên ---
    const cleanText = text.toLowerCase().trim();
    const cacheKey = `${sourceLang}-${targetLang}`;
    if (cleanText.length < 20 && localCache[cacheKey] && localCache[cacheKey][cleanText]) {
      await messageRef.update({
        [`translations.${targetLang}`]: localCache[cacheKey][cleanText],
        translateStatus: 'done',
        backendTotalMs: Date.now() - t0,
        translatedAt: FieldValue.serverTimestamp(),
      });
      console.log("⏱️ [TRANSLATE] cache hit, backendTotalMs =", Date.now() - t0);
      return;
    }

    // ✅ đo riêng thời gian gọi Gemini
    const prompt = `Translate to ${targetLang === 'ja' ? 'Japanese' : 'Vietnamese'}. Output strictly the translation only. No markdown, no quotes. Text: "${text}"`;

    console.log("⏱️ [TRANSLATE] before gemini");
    const tGeminiStart = Date.now();
    const result = await model.generateContent(prompt);
    const tGeminiEnd = Date.now();
    console.log("⏱️ [TRANSLATE] after gemini, geminiLatencyMs =", tGeminiEnd - tGeminiStart);

    const finalTranslatedText = sanitizeAIOutput(result.response.text());

    if (finalTranslatedText.length > text.length * 4 + 40 && text.length > 5) {
      throw new Error("hallucination_detected");
    }

    const backendTotalMs = Date.now() - t0;

    await messageRef.update({
      [`translations.${targetLang}`]: finalTranslatedText,
      translateStatus: 'done',
      translateError: null,
      translationMeta: { provider: "gemini", v: 1 },

      // ✅ lưu số đo
      geminiLatencyMs: tGeminiEnd - tGeminiStart,
      backendTotalMs,
      translatedAt: FieldValue.serverTimestamp(),
    });

    console.log("✅ [TRANSLATE] done", {
      chatId,
      messageId,
      geminiLatencyMs: tGeminiEnd - tGeminiStart,
      backendTotalMs,
    });

  } catch (error) {
    console.error("Lỗi dịch:", error);

    const messageRef = db.collection('chats').doc(chatId).collection('messages').doc(messageId);

    let errorCode = "unknown_error";
    if (error.message?.includes("hallucination")) errorCode = "hallucination";
    else if (error.message?.includes("429") || error.message?.includes("quota")) errorCode = "429_rate_limit";
    else if (String(error).includes("403")) errorCode = "403_forbidden";

    await messageRef.update({
      translateStatus: 'failed',
      translateError: errorCode,
      translateAttempts: FieldValue.increment(1),
      backendTotalMs: Date.now() - t0, // ✅ log cả khi fail
      failedAt: FieldValue.serverTimestamp(),
    });
  }
};