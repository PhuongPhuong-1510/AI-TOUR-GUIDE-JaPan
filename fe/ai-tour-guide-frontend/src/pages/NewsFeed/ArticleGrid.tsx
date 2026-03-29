import React from 'react';
import { Link } from "react-router-dom";   // <-- THÊM VÀO ĐÂY
import { MapPin, Clock } from 'lucide-react'; // Thêm icon Clock cho đẹp
interface Article {
    id: string;
    image: string;
    title: string;
    category: string;
        createdAt?: any; // Thêm trường này để nhận thời gian từ API

    [key: string]: any; // nếu có các trường khác

}

interface ArticleGridProps {
    articles: Article[];
    loading: boolean;
    activeTab?: string; // Nhận thêm prop activeTab để biết đang ở tab nào
}
const formatTimeAgo = (dateInput: any) => {
    if (!dateInput) return "";
    
    // Chuyển đổi dữ liệu đầu vào thành đối tượng Date
    // (Xử lý cả trường hợp Timestamp của Firebase hoặc chuỗi ISO)
    const date = new Date(dateInput?.seconds ? dateInput.seconds * 1000 : dateInput);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    // Logic hiển thị
    if (diffInSeconds < 60) return "Vừa xong";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} phút trước`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} giờ trước`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} ngày trước`; // Dưới 30 ngày
    
    // Nếu lâu quá thì hiện ngày tháng năm (VD: 20/11/2023)
    return date.toLocaleDateString('vi-VN');
};

const ArticleGrid: React.FC<ArticleGridProps> = ({ articles, loading, activeTab }) => {
    if (loading) return <div className="text-center py-20 text-slate-500">Đang tải trải nghiệm tuyệt vời...</div>;
    if (!articles.length) return <p className="text-center py-20 text-slate-500">Chưa có bài viết nào.</p>;

    // 🔥 GIAO DIỆN RIÊNG CHO TAB "TRẢI NGHIỆM" (Style JapanTravel)
    if (activeTab === 'Trải nghiệm') {
        return (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-10 mb-16">
                {articles.map((item) => (
                    <Link key={item.id} to={`/news/${item.id}`} className="group relative block overflow-hidden rounded-2xl cursor-pointer">
                        {/* Ảnh khổ dọc (Aspect Ratio 3/4) */}
                        <div className="aspect-square w-full overflow-hidden">               <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover transition duration-700 group-hover:scale-110"
                            onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=600";
                            }}
                        />
                        </div>

                        {/* Overlay Gradient đen mờ dần từ dưới lên */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 group-hover:opacity-100 transition"></div>

                        {/* Nội dung đè lên ảnh */}
                        <div className="absolute bottom-0 left-0 p-5 w-full text-white">
                            <div className="flex items-center gap-1 text-xs font-medium text-rose-300 mb-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition duration-300 delay-100">
                                <MapPin size={14} />
                                {item.location || "Nhật Bản"}
                            </div>

                            <h3 className="text-lg font-sans font-bold leading-tight drop-shadow-md group-hover:text-rose-200 transition">
                                {item.title ? item.title.normalize('NFC') : item.title}                            </h3>

                            <p className="text-xs text-gray-300 mt-2 line-clamp-2 opacity-80">
                                {item.summary}
                                
                            </p>
                            <span className="text-xs text-gray-400 whitespace-nowrap mb-1 flex items-center gap-1">
                                    <Clock size={12} />
                                    {formatTimeAgo(item.createdAt)}
                                </span>
                            
                        </div>
                        
                    </Link>
                ))}
            </div>
        );
    }

    // 🔥 GIAO DIỆN CŨ CHO CÁC TAB KHÁC (Tin tức, Văn hóa...)
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {/* ... (Code cũ của bạn giữ nguyên ở đây) ... */}
            {articles.map((item) => (
                <Link key={item.id} to={`/news/${item.id}`}>
                    {/* ... Copy y nguyên code render cũ của bạn vào đây ... */}
                    <div className="group cursor-pointer">
                        <div className="relative overflow-hidden rounded-2xl aspect-[4/3] mb-4 shadow-sm">
                            <img
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-cover transform group-hover:scale-105 transition duration-500"
                                onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=600&auto=format&fit=crop";
                                }}
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition duration-300"></div>
                        </div>

                        <h3 className="text-xl font-sans font-medium text-slate-800 mb-1 group-hover:text-pink-600 transition">
                            {item.title ? item.title.normalize('NFC') : item.title}
                        </h3>
                        

                        <span className="text-xs text-slate-400 flex items-center gap-1">
                                <Clock size={12} />
                                {formatTimeAgo(item.createdAt)}
                            </span>
                    </div>
                </Link>
            ))}
        </div>
    );
};

export default ArticleGrid;
