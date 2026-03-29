// routes/arRoutes.js
import express from "express";
import pool from "../config/supabase.js"; // File kết nối DB nãy mình vừa làm

const router = express.Router();

/**
 * GET /api/ar/nearby
 * Nhận vào: lat, lng, radius (bán kính - mặc định 1000m)
 */
router.get("/nearby", async (req, res) => {
  try {
    const { lat, lng, radius = 1000 } = req.query;

    // Kiểm tra xem Frontend có gửi đủ tọa độ không
    if (!lat || !lng) {
      return res.status(400).json({ error: "Thiếu tọa độ lat hoặc lng" });
    }

    // Câu lệnh SQL "Ma thuật" của PostGIS
    // Dùng ST_DWithin để quét bán kính siêu tốc.
    // Dùng ST_X và ST_Y để tách tọa độ từ PostGIS trả về số thập phân bình thường cho Frontend dễ đọc.
    const query = `
      SELECT 
        id, 
        firebase_uid, 
        content, 
        image_url, 
        rating,
        ST_X(location::geometry) AS lng,
        ST_Y(location::geometry) AS lat,
        status,
        created_at
      FROM ar_postcards
      WHERE 
        ST_DWithin(
          location, 
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 
          $3
        )
        AND status = 'active'
    `;

    // Lưu ý: PostGIS nhận tham số theo thứ tự (Kinh độ, Vĩ độ) -> (Lng, Lat)
    const values = [parseFloat(lng), parseFloat(lat), parseInt(radius)];
    const result = await pool.query(query, values);

    // Trả kết quả về cho Frontend
    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });

  } catch (error) {
    console.error("❌ Lỗi API nearby:", error);
    res.status(500).json({ error: "Lỗi server khi tìm bưu thiếp AR" });
  }
});


/**
 * POST /api/ar/create
 * Nhiệm vụ: Lưu bưu thiếp người dùng tạo vào Database
 */
router.post("/create", async (req, res) => {
  try {
    // Lấy dữ liệu từ Frontend gửi lên
    const { firebase_uid, content, image_url, lat, lng, rating = 5 } = req.body;

    // 1. Kiểm tra xem có gửi thiếu gì không
    if (!firebase_uid || !content || !lat || !lng) {
      return res.status(400).json({ error: "Thiếu thông tin bắt buộc (uid, content, lat, lng)" });
    }

    // 2. Câu lệnh SQL Insert vào PostGIS
    // Hàm ST_SetSRID(ST_MakePoint(lng, lat), 4326) dùng để biến tọa độ số thành Điểm không gian
    const query = `
      INSERT INTO ar_postcards (firebase_uid, content, image_url, rating, location)
      VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography)
      RETURNING id, created_at;
    `;

    // Nhớ thứ tự: Lng (Kinh độ) trước, Lat (Vĩ độ) sau
    const values = [firebase_uid, content, image_url, rating, parseFloat(lng), parseFloat(lat)];
    
    const result = await pool.query(query, values);

    // 3. Trả về thành công
    res.status(201).json({
      success: true,
      message: "Đã thả bưu thiếp AR thành công!",
      data: result.rows[0]
    });

  } catch (error) {
    console.error("❌ Lỗi tạo bưu thiếp:", error);
    res.status(500).json({ error: "Lỗi server khi lưu bưu thiếp" });
  }
});

//(Lưu ý MVP: Tạm thời mình cho phép Frontend truyền thẳng firebase_uid lên để dễ test. Sau này khi ghép Frontend thật, mình sẽ bật cái Middleware Firebase Admin lên để bảo mật sau).

export default router;


