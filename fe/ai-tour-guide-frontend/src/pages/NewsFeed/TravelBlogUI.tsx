import React, { useState, useEffect, useRef } from 'react';
import {
  Map, Headphones, Bookmark, Heart, MessageCircle,
  ChevronRight, MapPin, Square
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useNavigate } from 'react-router-dom';
import {
  geocodeGeoapify,
  getNearbyJapanesePlaces,
  NearbyPlace as ServiceNearbyPlace
} from '../../services/geocodeService';
import { DEV_LAT, DEV_LON } from '../../constants/locationData';
declare global {
  interface Window {
    responsiveVoice: any;
  }
}
interface Article {
  id: string;
  title: string;
  category?: string;
  image?: string;
  content?: string;
  summary?: string;
  videoUrl?: string;
  videoThumbnail?: string;
  gallery?: string[];
  location?: string;
}


interface TravelBlogUIProps {
  article: Article;
}

const TravelBlogUI: React.FC<TravelBlogUIProps> = ({ article }) => {
  const navigate = useNavigate();
  const [likedItems, setLikedItems] = useState<{ [key: string]: boolean }>({
    fushimi: false,
    arashiyama: false,
    kinkaku: false,
  });

  const toggleLike = (key: string) => {
    setLikedItems(prev => ({ ...prev, [key]: !prev[key] }));
  };
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState<any[]>([]);
  // Lưu tọa độ của BÀI VIẾT (Điểm đến)
  const [destinationCoords, setDestinationCoords] = useState<{ lat: number, lon: number } | null>(null);
  // 3. THÊM: Hàm loại bỏ ký tự Markdown để giọng đọc tự nhiên hơn
  const stripMarkdown = (md: string) => {
    if (!md) return "";
    return md
      .replace(/[#*`_\[\]]/g, '') // Bỏ ký tự đặc biệt
      .replace(/\!\[.*?\]\(.*?\)/g, '') // Bỏ hình ảnh
      .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Giữ text trong link, bỏ url
      .replace(/\n/g, ' '); // Thay xuống dòng bằng khoảng trắng để đọc liền mạch
  };
  const handleToggleSpeak = () => {
    // Kiểm tra thư viện đã tải chưa
    if (!window.responsiveVoice) {
      alert("Đang tải giọng đọc, vui lòng đợi giây lát...");
      return;
    }

    // Nếu đang đọc -> Dừng lại
    if (window.responsiveVoice.isPlaying()) {
      window.responsiveVoice.cancel();
      setIsSpeaking(false);
      return;
    }

    // Nếu chưa đọc -> Bắt đầu đọc
    const cleanContent = stripMarkdown(article.content || "");
    const textToRead = `${article.title}. ${cleanContent}`;

    if (!textToRead.trim()) return;

    // Gọi ResponsiveVoice đọc giọng Nữ Việt Nam
    window.responsiveVoice.speak(textToRead, "Vietnamese Female", {
      rate: 1.0,
      onstart: () => setIsSpeaking(true),
      onend: () => setIsSpeaking(false),
      onerror: () => setIsSpeaking(false)
    });
  };
  // Dọn dẹp khi thoát trang
  useEffect(() => {
    return () => {
      if (window.responsiveVoice) {
        window.responsiveVoice.cancel();
      }
    };
  }, []);
  // 👇 THÊM 4: Logic tìm kiếm địa điểm khi bài viết được load
  useEffect(() => {
    const fetchMapData = async () => {
      // Ưu tiên lấy location trong DB, nếu không có thì lấy title
      const query = article.location || article.title;
      if (!query) return;

      try {
        // Bước A: Đổi tên địa điểm -> Tọa độ (Lat/Lon)
        const coords = await geocodeGeoapify(query);

        if (coords) {
          setDestinationCoords({ lat: coords[0], lon: coords[1] }); // Lưu tọa độ bài viết

          // Bước B: Tìm quán xá xung quanh tọa độ đó
          const places = await getNearbyJapanesePlaces(coords[0], coords[1], 1000); // 1000m
          setNearbyPlaces(places); // Lưu danh sách để hiển thị
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchMapData();
  }, [article]);

  // 👇 THÊM 5: Hàm xử lý khi bấm nút "Xem bản đồ"
  // Hàm này chuẩn bị dữ liệu để bắn sang trang Map
  const handleNavigateToMap = (targetLat?: number, targetLon?: number) => {
    // Nếu bấm vào địa điểm con thì lấy tọa độ con, không thì lấy tọa độ bài viết chính
    const endLat = targetLat || destinationCoords?.lat;
    const endLon = targetLon || destinationCoords?.lon;

    if (!endLat || !endLon) return alert("Chưa có tọa độ!");

    navigate("/map", {
      state: {
        startLat: DEV_LAT, // Điểm đi: Luôn là vị trí giả lập ở Nhật
        startLon: DEV_LON,
        endLat: endLat,    // Điểm đến: Vị trí bài viết hoặc địa điểm lân cận
        endLon: endLon,
      },
    });
  };





  const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=600";

  // Kiểm tra category để ẩn/hiện widget
  const isExperience = article.category === 'Trải nghiệm' || article.category === 'Hành trình';

  // Hàm kiểm tra xem có phải link Youtube không
  const isYoutube = (url: string) => {
    return url.includes("youtube.com") || url.includes("youtu.be");
  };

  // Hàm chuyển link Youtube thường thành link nhúng (Embed)
  const getYoutubeEmbedUrl = (url: string) => {
    if (url.includes("watch?v=")) {
      return url.replace("watch?v=", "embed/").split("&")[0];
    }
    if (url.includes("youtu.be/")) {
      return url.replace("youtu.be/", "www.youtube.com/embed/").split("?")[0];
    }
    return url;
  };

  if (!article) return null;

  return (
    <div className="min-h-screen bg-[#FFF5F2] font-sans text-[#5A4D44] selection:bg-rose-200 relative overflow-x-hidden">

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Inter:wght@300;400;500;600&display=swap');
        .font-serif-display { font-family: 'Playfair Display', serif; }
        .font-sans-body { font-family: 'Inter', sans-serif; }
      `}</style>

      {/* HERO SECTION */}
      <div className="relative w-full h-[50vh] md:h-[65vh]">
        <div className="absolute inset-0 z-0">
          <img
            src={article.image || FALLBACK_IMAGE}
            alt={article.title}
            className="w-full h-full object-cover object-top"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE; }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-[#FFF5F2]/40 to-[#FFF5F2]"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFF5F2]/80 via-transparent to-transparent"></div>
        </div>

        <nav className="absolute top-0 left-0 w-full z-20 px-6 py-6 flex justify-between items-center max-w-7xl mx-auto">
          <button
            onClick={() => navigate('/new')}
            className="bg-white/40 backdrop-blur-md p-2 rounded-full cursor-pointer hover:bg-white/60 transition group"
          >
            <ChevronRight className="rotate-180 text-[#4A3B32] group-hover:-translate-x-1 transition-transform" size={24} />
          </button>
        </nav>

        <div className="absolute bottom-10 left-0 w-full z-10 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <span className="bg-white/30 backdrop-blur-md border border-white/50 text-[#4A3B32] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {article.category || "Tin tức"}
            </span>
          </div>
          <h1 className="font-serif-display text-5xl md:text-7xl text-[#4A3B32] leading-tight drop-shadow-sm animate-fade-in-up">
            {article.title || "Tiêu đề bài viết"}
          </h1>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="max-w-6xl mx-auto px-6 md:px-12 pb-20 relative z-10 -mt-8">

        {/* ACTION BAR - ĐÃ SỬA: Luôn hiện container, chỉ ẩn nút Map nếu không phải trải nghiệm */}
        <div className="bg-white/60 backdrop-blur-xl border border-white/50 shadow-sm rounded-full py-3 px-6 md:px-8 mb-12 inline-flex items-center gap-6 md:gap-10 overflow-x-auto max-w-full">

          {/* Nút Xem Bản Đồ: Chỉ hiện khi là Trải nghiệm */}
          {isExperience && (
            <>
              <button onClick={() => handleNavigateToMap()} // 👈 THÊM DÒNG NÀY
                className="flex items-center gap-2 text-sm font-medium text-[#4A3B32] whitespace-nowrap hover:text-rose-600 transition group">
                <Map size={18} className="group-hover:scale-110 transition-transform" />
                Xem bản đồ
              </button>
              <div className="w-px h-4 bg-gray-300"></div>
            </>
          )}

          {/* Nút Nghe bài viết: Luôn hiện */}
          {/* Nút Nghe bài viết: ĐÃ SỬA */}
          <button
            onClick={handleToggleSpeak} // Thêm sự kiện onClick
            className={`flex items-center gap-2 text-sm font-medium whitespace-nowrap transition group ${isSpeaking ? 'text-rose-600' : 'text-[#4A3B32] hover:text-rose-600'
              }`}
          >
            {isSpeaking ? (
              // Icon khi đang đọc (Nút Dừng)
              <>
                <Square size={18} className="fill-current animate-pulse" />
                Dừng đọc
              </>
            ) : (
              // Icon khi chưa đọc
              <>
                <Headphones size={18} className="group-hover:scale-110 transition-transform" />
                Nghe bài viết
              </>
            )}
          </button>

          <div className="w-px h-4 bg-gray-300"></div>

          {/* Nút Lưu bài: Luôn hiện */}
          <button className="flex items-center gap-2 text-sm font-medium text-[#4A3B32] whitespace-nowrap hover:text-rose-600 transition group">
            <Bookmark size={18} className="group-hover:scale-110 transition-transform" />
            Lưu bài
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

          {/* LEFT COLUMN */}
          <div className={isExperience ? "lg:col-span-7 space-y-8 font-sans-body" : "lg:col-span-8 lg:col-start-3 space-y-8 font-sans-body"}>

            <div className="prose prose-lg prose-rose max-w-none text-gray-700 leading-loose">
              {article.content ? (
                <ReactMarkdown
                  components={{
                    h1: ({ node, ...props }) => <h1 className="font-serif-display text-3xl text-[#4A3B32] mt-8 mb-4" {...props} />,
                    h2: ({ node, ...props }) => <h2 className="font-serif-display text-2xl text-[#4A3B32] mt-8 mb-4 border-l-4 border-rose-300 pl-4" {...props} />,
                    h3: ({ node, ...props }) => <h3 className="font-serif-display text-xl text-[#4A3B32] mt-6 mb-3" {...props} />,
                    p: ({ node, ...props }) => <p className="mb-4 text-[#5A4D44]" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc list-inside space-y-2 mb-4 bg-white/50 p-4 rounded-xl border border-rose-100" {...props} />,
                    li: ({ node, ...props }) => <li className="marker:text-rose-400" {...props} />,
                    strong: ({ node, ...props }) => <strong className="font-semibold text-rose-700" {...props} />,
                    img: ({ node, ...props }) => (
                      <img
                        className="rounded-2xl shadow-md w-full my-6 object-cover hover:shadow-xl transition duration-500"
                        {...props}
                        alt={props.alt || "Travel Image"}
                        onError={(e) => (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE}
                      />
                    ),
                    blockquote: ({ node, ...props }) => (
                      <blockquote className="border-l-4 border-rose-400 bg-rose-50 p-4 rounded-r-xl italic text-gray-600 my-6" {...props} />
                    )
                  }}
                >
                  {article.content}
                </ReactMarkdown>
              ) : (
                <p>Nội dung đang được cập nhật...</p>
              )}
            </div>

            {/* 👇 VIDEO SECTION - ĐÃ SỬA ĐỂ CHẠY YOUTUBE */}
            {article.videoUrl && (
              <div className="relative w-full aspect-video rounded-3xl overflow-hidden shadow-lg mt-6 bg-black">
                {isYoutube(article.videoUrl) ? (
                  // Nếu là link YouTube -> Dùng iframe
                  <iframe
                    className="w-full h-full"
                    src={getYoutubeEmbedUrl(article.videoUrl)}
                    title="YouTube video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                ) : (
                  // Nếu là link MP4 thường -> Dùng thẻ video
                  <video
                    controls
                    src={article.videoUrl}
                    poster={article.videoThumbnail || FALLBACK_IMAGE}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            )}

            <div className="bg-[#FFF0EB] rounded-3xl p-8 border border-rose-100 relative overflow-hidden mt-8 shadow-sm">
              <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                <img src="https://cdn-icons-png.flaticon.com/512/4712/4712109.png" className="w-32 h-32" alt="ai-bg" />
              </div>
              <h3 className="font-serif-display text-2xl text-[#4A3B32] mb-4 flex items-center gap-2 relative z-10">
                Tóm tắt nhanh (AI) <span className="text-xs bg-rose-200 text-rose-700 px-2 py-0.5 rounded-full font-sans font-bold">BETA</span>
              </h3>
              <div className="relative z-10">
                <p className="text-[#6D5D53] font-medium leading-relaxed text-justify">
                  {article.summary || "Đang cập nhật bản tóm tắt..."}
                </p>
                <p className="text-sm text-rose-400 italic mt-4 border-t border-rose-200/50 pt-3">
                  *Nội dung được tạo tự động bởi Gemini AI.
                </p>
              </div>
            </div>

            {/* SUGGESTION BAR - Chỉ hiện nếu là Trải nghiệm */}
            
          </div>

          {/* RIGHT COLUMN */}
          {isExperience && (
            <div className="lg:col-span-5 space-y-8">
              <div className="rounded-3xl overflow-hidden shadow-md h-56 relative group">
                <img
                  src={(article.gallery && article.gallery.length > 0) ? article.gallery[0] : (article.image || FALLBACK_IMAGE)}
                  alt="Góc nhìn từ xa"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    target.onerror = null;
                    target.src = FALLBACK_IMAGE;
                  }}
                />
                <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur px-4 py-2 rounded-xl text-xs font-bold text-[#4A3B32] shadow-sm flex items-center gap-2">
                  <MapPin size={12} className="text-rose-500" /> Góc nhìn từ xa
                </div>
              </div>

              <div className="bg-[#FFF0EB]/60 rounded-3xl p-6 backdrop-blur-sm border border-white/40">
                <h3 className="font-serif-display text-xl text-[#4A3B32] mb-5">Địa điểm lân cận</h3>
                <ul className="space-y-4">

                  {/* Nếu có dữ liệu thật → render */}
                  {nearbyPlaces.length > 0 ? (
                    nearbyPlaces.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between group cursor-pointer"
                        onClick={() => handleNavigateToMap(item.lat, item.lon)}
                      >
                        <div className="flex items-center gap-3">
                          {/* Avatar + Icon Like */}
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors 
              ${likedItems[item.id]
                                ? 'bg-rose-400 text-white shadow-rose-200 shadow-lg'
                                : 'bg-white text-rose-300'
                              }`}
                          >
                            <Heart
                              size={14}
                              fill={likedItems[item.id] ? "currentColor" : "none"}
                            />
                          </div>

                          {/* Tên & khoảng cách */}
                          <div>
                            <p className="font-medium text-[#4A3B32] text-sm group-hover:text-rose-600 transition">
                              {item.name}
                            </p>

                            <p className="text-xs text-gray-400">
                              {item.distance} m
                            </p>
                          </div>
                        </div>

                        {/* Nút like hiện khi hover */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // 🔥 Không trigger click mở bản đồ
                            toggleLike(item.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 transition text-gray-400 hover:text-rose-500"
                        >
                          <Heart size={16} />
                        </button>
                      </li>
                    ))
                  ) : (
                    <p className="text-gray-400">Đang tải địa điểm...</p>
                  )}

                </ul>

              </div>

              {/* 3. MAP PREVIEW CARD (Đã sửa lỗi ảnh + Thêm click) */}
              <div 
                onClick={() => handleNavigateToMap()} // 👈 THÊM DÒNG NÀY: Bấm vào là đi
                className="rounded-3xl overflow-hidden h-64 relative shadow-md group cursor-pointer border-4 border-white"
              >
                {/* Ảnh nền Map */}
                <img
                  // 👇 Mình thay bằng link ảnh map minh họa chung chung (ổn định hơn link cũ)
                  src="https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=600&auto=format&fit=crop"
                  alt="Map preview"
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition"
                  // 👇 Thêm dòng này: Nếu ảnh lỗi thì tự lấy ảnh bài viết đắp vào
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    target.src = article.image || FALLBACK_IMAGE; 
                  }}
                />

                {/* Icon Map Pin ở giữa (Hiệu ứng nhảy nhảy) */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-rose-500 drop-shadow-lg animate-bounce">
                  <MapPin size={40} fill="currentColor" className="text-rose-600" />
                </div>

                {/* Nhãn Mapbox ở góc dưới */}
                <div className="absolute bottom-4 left-4 bg-white px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 flex items-center gap-1 shadow-sm">
                  <Map size={12} /> Bấm để chỉ đường
                </div>
              </div>

              
            </div>
          )}
        </div>

        {/* FOOTER SPACER - Chỉ hiện khi là Trải nghiệm */}
        {isExperience && (
          <div className="h-32 flex items-center justify-center opacity-40">
            <span className="h-1 w-20 bg-gray-300 rounded-full"></span>
          </div>
        )}

      </div>
    </div>
  );
};

export default TravelBlogUI;