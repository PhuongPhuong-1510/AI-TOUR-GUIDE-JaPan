// config/db.js
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Bắt buộc khi dùng Supabase
  }
});

// Chạy thử kết nối
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Lỗi kết nối PostgreSQL:', err.stack);
  } else {
    console.log('✅ Đã kết nối thành công đến Supabase (PostGIS)');
    release(); // giải phóng client
  }
});

export default pool;