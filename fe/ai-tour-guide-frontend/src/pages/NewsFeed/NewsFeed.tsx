import { useState, useEffect } from 'react';
import Header from '../../components/Header';
import HeroSection from './HeroSection';
import CategoryTabs from './CategoryTabs';
import ArticleGrid from './ArticleGrid';
// import Suggestions from './Suggestions';
import ChatLauncher from './ChatLauncher';
import { reverseGeocodeGeoapify } from '../../services/geocodeService';
// Thêm vào dòng import ở đầu file
import { DEV_LAT, DEV_LON } from '../../constants/locationData';
const NewsFeed = () => {
    const [activeTab, setActiveTab] = useState('Tin tức');
    const [chatVisible, setChatVisible] = useState(false);
    const [searchValue, setSearchValue] = useState("");
    
    // State dữ liệu
    const [articles, setArticles] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false); // Loading riêng cho nút xem thêm
    const [hasMore, setHasMore] = useState(true); // Còn dữ liệu để load không?
    const [currentCity, setCurrentCity] = useState<string>("địa điểm này"); // Giá trị mặc định
    const categories = ['Tin tức', 'Cẩm nang', 'Văn hóa', 'Trải nghiệm'];

    // const suggestions = [
    //     { id: 1, image: "https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?q=80&w=600&auto=format&fit=crop", title: "Những điểm đến nổi bật" },
    //     { id: 2, image: "https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?q=80&w=600&auto=format&fit=crop", title: "Chỗ ở sang trọng tại Nhật Bản" }
    // ];

    // Hàm gọi API (dùng chung cho cả load đầu và load thêm)
    const fetchArticles = async (isLoadMore = false, customSearch: string | null = null) => {
        if (isLoadMore) setLoadingMore(true);
        else setLoading(true);

        try {
            let url = `http://localhost:5000/api/news?`;
            
            url += `category=${encodeURIComponent(activeTab)}`;

            // 3. Lấy từ khóa tìm kiếm
            const query = customSearch !== null ? customSearch : searchValue;

            // 4. Nếu có từ khóa -> Nối thêm vào URL bằng dấu &
            if (query.trim()) {
                url += `&search=${encodeURIComponent(query)}`; 
            }
            
            // ... (Phần logic phân trang phía sau giữ nguyên)
            if (isLoadMore && articles.length > 0) {
                const lastArticle = articles[articles.length - 1];
                if (lastArticle.createdAt) {
                    url += `&lastCreatedAt=${lastArticle.createdAt}`;
                }
            }

            const response = await fetch(url);
            const newData = await response.json();

            if (newData.length < 6) setHasMore(false);

            if (isLoadMore) {
                setArticles(prev => [...prev, ...newData]);
            } else {
                setArticles(newData);
                // Nếu đang search (dù là custom hay state) thì thường không phân trang kiểu cũ
                setHasMore(newData.length === 6 && !query); 
            }

        } catch (error) {
            console.error("Lỗi khi tải bài viết:", error);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    // 2. Thêm hàm xử lý cho nút "Khám phá ngay"
    const handleExplore = () => {
        // Nếu chưa có tên thành phố thì không làm gì
        if (!currentCity || currentCity === "địa điểm này") return;

        setSearchValue(currentCity); // 1. Cập nhật ô input cho người dùng thấy
        setArticles([]);             // 2. Xóa list cũ
        setHasMore(false);           
        fetchArticles(false, currentCity); // 3. Gọi API NGAY LẬP TỨC với tên thành phố
    };
    const handleSearch = () => {
        setArticles([]);      // Reset danh sách cũ
        setHasMore(false);    // Tắt load more tạm thời
        fetchArticles(false); // Gọi API tìm kiếm
    };


    // --- Thay thế từ dòng 68 đến dòng 92 trong file cũ của bạn ---

    // 1. Xử lý khi đổi Tab
    // Khi đổi Tab -> Giữ nguyên từ khóa tìm kiếm (nếu có) và lọc lại theo Tab mới
    useEffect(() => {
        setArticles([]);      
        setHasMore(true);     
        
        // 👇 BỎ DÒNG NÀY ĐI: setSearchValue(""); 
        // Để khi đổi sang tab "Văn hóa", nó vẫn nhớ từ khóa "Kyoto"
        
        fetchArticles(false); 
    }, [activeTab]);
    // 2. Xử lý khi xóa trắng tìm kiếm (hoặc do lệnh setSearchValue("") ở trên kích hoạt)
    useEffect(() => {
        if (searchValue === "") {
            setArticles([]);
            setHasMore(true);
            fetchArticles(false);
        }
    }, [searchValue]);
    // --- EFFECT: LẤY TÊN THÀNH PHỐ (Để hiển thị ở HeroSection) ---
    useEffect(() => {
        const fetchLocationName = async () => {
            // Dùng tọa độ giả lập (Nhật Bản) để đồng bộ với Home
            // Hoặc dùng navigator.geolocation nếu muốn lấy vị trí thật
            const cityName = await reverseGeocodeGeoapify(DEV_LAT, DEV_LON);
            if (cityName) {
                setCurrentCity(cityName);
            }
        };
        fetchLocationName();
    }, []);

    return (
        <div className="min-h-screen bg-[#FFF5F2] font-sans text-slate-800 selection:bg-rose-200">
            <div className="relative z-20"><Header onChatClick={() => setChatVisible(true)} /></div>
            <main className="container mx-auto px-4 py-6 max-w-6xl relative z-10">
<HeroSection 
    searchValue={searchValue} 
    setSearchValue={setSearchValue} 
    onSearch={handleSearch}
    currentCity={currentCity} // 👈 THÊM DÒNG NÀY
    onExplore={handleExplore} // 👈 THÊM DÒNG NÀY
/>                <CategoryTabs categories={categories} activeTab={activeTab} setActiveTab={setActiveTab} />
               
                <ArticleGrid articles={articles} loading={loading} activeTab={activeTab} />

                {/* NÚT XEM THÊM */}
                {hasMore && !loading && articles.length > 0 && (
                    <div className="flex justify-center mb-16">
                        <button 
                            onClick={() => fetchArticles(true)}
                            disabled={loadingMore}
                            className="px-8 py-3 bg-white border border-rose-200 text-rose-500 rounded-full font-medium hover:bg-rose-50 hover:border-rose-300 transition-all disabled:opacity-50 flex items-center gap-2 shadow-sm"
                        >
                            {loadingMore ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
                                    Đang tải thêm...
                                </>
                            ) : (
                                "Xem thêm bài viết"
                            )}
                        </button>
                    </div>
                )}

                {!hasMore && articles.length > 0 && (
                    <p className="text-center text-slate-400 mb-16 italic">Bạn đã xem hết danh sách.</p>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-end border-t border-rose-100 pt-10">
                    <div className="lg:col-span-3">
                        {/* <h3 className="text-2xl font-serif font-medium text-slate-800 mb-6">Có thể bạn quan tâm</h3>
                        <Suggestions suggestions={suggestions} /> */}
                    </div>
                    <ChatLauncher chatVisible={chatVisible} setChatVisible={setChatVisible} />
                </div>
            </main>
        </div>
    );
};

export default NewsFeed;