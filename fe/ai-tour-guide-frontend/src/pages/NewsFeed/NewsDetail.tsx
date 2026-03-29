import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import TravelBlogUI from "./TravelBlogUI";

interface Article {
    id: string;
    title: string;
    coverImage?: string;
    content?: string;
    videoUrl?: string;
    videoThumbnail?: string;
    gallery?: string[];
}

const NewsDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [article, setArticle] = useState<Article | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchArticle = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await fetch(`http://localhost:5000/api/news/${id}`);
                if (!res.ok) throw new Error("Lỗi khi tải dữ liệu");
                const data: Article = await res.json();
                console.log("Fetched article:", data); // <-- in ra toàn bộ object
                setArticle(data);
            } catch (err: any) {
                setError(err.message || "Lỗi không xác định");
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchArticle();
    }, [id]);


    if (loading) return <p className="text-center mt-20 text-gray-500">Đang tải bài viết...</p>;
    if (error) return <p className="text-center mt-20 text-red-500">{error}</p>;
    if (!article) return <p className="text-center mt-20 text-gray-500">Không tìm thấy bài viết</p>;

    return <TravelBlogUI article={article} />;
};

export default NewsDetail;
