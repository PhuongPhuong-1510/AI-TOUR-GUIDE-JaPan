import express from "express";
import { collection, getDocs, query, where, doc, getDoc, orderBy, limit, startAfter } from "firebase/firestore";
import { db } from "../config/firebase.js";

const router = express.Router();

// --- 1. Lấy danh sách bài viết (Có Tìm kiếm & Phân trang) ---
router.get("/", async (req, res) => {
    try {
        const category = req.query.category;
        const lastCreatedAt = req.query.lastCreatedAt;
        const search = req.query.search; // 👈 Lấy từ khóa tìm kiếm
        const pageSize = 6;

        const articlesRef = collection(db, "articles");

        // 🔍 TRƯỜNG HỢP 1: CÓ TỪ KHÓA TÌM KIẾM
        // (Logic: Lấy dữ liệu theo Category trước -> Sau đó lọc Search thủ công bằng JS)
        if (search && search.trim() !== "") {
            
            // BƯỚC 1: Tạo điều kiện truy vấn cơ bản (Sắp xếp mới nhất)
            let searchConditions = [orderBy("createdAt", "desc")];

            // 👇 QUAN TRỌNG: Nếu có category -> Thêm điều kiện WHERE vào query
            // Để đảm bảo chỉ tìm kiếm trong danh mục hiện tại (Ví dụ: Chỉ tìm trong "Văn hóa")
            if (category) {
                searchConditions.unshift(where("category", "==", category));
            }

            // BƯỚC 2: Gọi Firestore
            // Lưu ý: Query này cần Composite Index (category + createdAt) trong Firestore.
            // Nếu lỗi "The query requires an index", hãy check Console log của Server và bấm vào link tạo Index.
            const q = query(articlesRef, ...searchConditions);
            const querySnapshot = await getDocs(q);
            
            const searchLower = search.toLowerCase();
            
            // BƯỚC 3: Map dữ liệu và Lọc theo từ khóa (Title hoặc Summary)
            const filteredArticles = querySnapshot.docs
                .map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        ...data,
                        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
                    };
                })
                .filter(item => {
                    const titleMatch = item.title?.toLowerCase().includes(searchLower);
                    const summaryMatch = item.summary?.toLowerCase().includes(searchLower);
                    return titleMatch || summaryMatch;
                });

            return res.json(filteredArticles);
        }

        // 📋 TRƯỜNG HỢP 2: KHÔNG TÌM KIẾM (Chạy logic Phân trang bình thường)
        let conditions = [orderBy("createdAt", "desc")];

        if (category) {
             conditions.unshift(where("category", "==", category));
        }

        if (lastCreatedAt) {
            conditions.push(startAfter(new Date(lastCreatedAt)));
        }

        conditions.push(limit(pageSize));

        const q = query(articlesRef, ...conditions);
        const querySnapshot = await getDocs(q);
        
        const articlesData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
            };
        });

        res.json(articlesData);

    } catch (error) {
        console.error("Lỗi lấy bài viết:", error);
        res.status(500).json({ error: "Lỗi server khi lấy dữ liệu" });
    }
});

// --- 2. Lấy chi tiết bài viết ---
router.get("/:id", async (req, res) => {
    const { id } = req.params;
    try {
        const docRef = doc(db, "articles", id);
        const docSnap = await getDoc(docRef);
        
        if (!docSnap.exists()) {
            return res.status(404).json({ error: "Bài viết không tồn tại" });
        }

        const data = docSnap.data();
        res.json({ 
            id: docSnap.id, 
            ...data,
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString()
        });
    } catch (err) {
        console.error("Lỗi lấy chi tiết:", err);
        res.status(500).json({ error: "Lỗi server" });
    }
});

export default router;