import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import RealMap from "../components/RealMap";
import Header from "../components/Header";
import { LeafletCoord } from "../utils/geoUtils";

// Hàm tính khoảng cách thực tế (theo mét) giữa 2 tọa độ GPS
const getDistanceInMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; 
  const p1 = lat1 * Math.PI/180;
  const p2 = lat2 * Math.PI/180;
  const dp = (lat2-lat1) * Math.PI/180;
  const dl = (lon2-lon1) * Math.PI/180;
  const a = Math.sin(dp/2) * Math.sin(dp/2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl/2) * Math.sin(dl/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c);
};

const MapExplorePage: React.FC = () => {
  const navigate = useNavigate();
  
  // Tọa độ Tokyo test
  const [currentPos, setCurrentPos] = useState<LeafletCoord | null>([35.6895, 139.6917]);
  const [arPlaces, setArPlaces] = useState<any[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<any>(null);
  const [distanceToSelected, setDistanceToSelected] = useState<number | null>(null);
  
  // Thêm biến loading để tránh crash
  const [isLoading, setIsLoading] = useState(true);

  // Gọi API lấy bưu thiếp khi vừa vào trang
  useEffect(() => {
    const fetchARPostcards = async () => {
      console.log("📡 Đang gọi API lấy bưu thiếp..."); 
      
      if (!currentPos) {
        console.log("⚠️ Chưa có tọa độ, hủy gọi API");
        return;
      }

      try {
        const [lat, lng] = currentPos;
        const res = await fetch(`http://localhost:5000/api/ar/nearby?lat=${lat}&lng=${lng}&radius=5000`);
        const data = await res.json();
        
        console.log("✅ Dữ liệu từ Backend:", data); 
        
        if (data.success) {
          setArPlaces(data.data);
        }
      } catch (error) {
        console.error("❌ Lỗi khi tải bưu thiếp AR:", error);
      } finally {
        setIsLoading(false); // Gọi API xong thì tắt loading
      }
    };

    fetchARPostcards();
  }, [currentPos]);

  // Xử lý khi user bấm vào 1 chấm đỏ trên Map
  const handleMarkerClick = (place: any) => {
    if (!currentPos) return;
    setSelectedPlace(place);
    const dist = getDistanceInMeters(currentPos[0], currentPos[1], place.lat, place.lng);
    setDistanceToSelected(dist);
  };

  // Nếu đang loading thì hiện chữ này thay vì màn hình trắng
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center font-bold text-xl text-gray-600">🌀 Đang tải bản đồ...</div>;
  }

  return (
    <div className="min-h-screen w-full flex flex-col relative overflow-hidden bg-gray-50">
      <div className="fixed top-0 left-0 w-full z-50 bg-white/80 backdrop-blur-md shadow-sm">
        <Header />
      </div>

      {/* ĐÃ FIX LỖI CHIỀU CAO: Thêm style height và mt-20 */}
      <div className="flex-1 mt-20 relative w-full" style={{ height: 'calc(100vh - 80px)' }}>
        <RealMap
          center={currentPos!}
          startCoord={null}
          endCoord={null}
          route={null}
          onMapClick={() => setSelectedPlace(null)} // Bấm ra ngoài thì ẩn popup
          arPlaces={arPlaces}
          onARMarkerClick={handleMarkerClick}
        />

        {/* BOTTOM SHEET: Hiện thông tin khi bấm vào bưu thiếp */}
        {selectedPlace && (
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 w-[90%] max-w-md bg-white rounded-3xl shadow-2xl p-6 z-[1000] animate-slide-up border border-gray-100">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Bưu thiếp lơ lửng</h3>
                <p className="text-sm text-gray-500 mt-1">Cách bạn: <span className="font-bold text-blue-600">{distanceToSelected}m</span></p>
              </div>
              <button onClick={() => setSelectedPlace(null)} className="text-gray-400 hover:text-red-500 font-bold">✕</button>
            </div>
            
            <p className="text-gray-700 italic border-l-4 border-rose-300 pl-3 bg-rose-50/50 py-2">
              "{selectedPlace.content}"
            </p>

            {/* LOGIC CỐT LÕI: Gating < 50m */}
            <div className="mt-6 flex gap-3">
              {distanceToSelected !== null && distanceToSelected <= 50 ? (
                <button 
                  onClick={() => navigate('/ar-view', { state: { place: selectedPlace } })}
                  className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 text-white py-3 rounded-xl font-bold shadow-lg shadow-rose-200 hover:scale-[1.02] transition-transform flex justify-center items-center gap-2"
                >
                  <span>👁️ Bật Lăng Kính AR</span>
                </button>
              ) : (
                <button 
                  disabled
                  className="flex-1 bg-gray-100 text-gray-400 py-3 rounded-xl font-bold flex justify-center items-center gap-2 cursor-not-allowed"
                >
                  <span>Lại gần dưới 50m để quét AR</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapExplorePage;