import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import SearchBar from "../components/SearchBar";
import { NearbyCard } from "../components/NearbyCard";
import MainMenu from "../components/MainMenu";
import ChatPopup from "../components/ChatPopup";
import Snowfall from "react-snowfall";

// Giữ nguyên import ảnh của bạn
import backgroundImage from "../assets/background1.jpg";
import chatbotImage from "../assets/chatbot.png";

import { GeoapifyFeature } from "../services/geocodeService";
import { useNearbyPlaces } from "../hooks/useNearbyPlaces";
import { NearbyCardProps } from "../types/places";

const Home: React.FC = () => {
  const [chatVisible, setChatVisible] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const navigate = useNavigate();

  const { nearbyData, currentPosition, isLoading } = useNearbyPlaces();

  // --- Handlers ---
  const handleNavigateToMap = (endLat?: number, endLon?: number) => {
    if (!currentPosition) return;
    const startLat = currentPosition.lat;
    const startLon = currentPosition.lon;
    navigate("/map", {
      state: {
        startLat,
        startLon,
        endLat: endLat || startLat,
        endLon: endLon || startLon,
      },
    });
  };

  const handleSearchSelect = (feature: GeoapifyFeature) => {
    handleNavigateToMap(feature.lat, feature.lon);
  };

  const handleCardClick = (item: NearbyCardProps) => {
    handleNavigateToMap(item.lat, item.lon);
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      {/* =================================================================== */}
      {/* ===== 🌸 BACKGROUND XỬ LÝ THEO PHONG CÁCH NHẬT 🌸 ===== */}
      {/* =================================================================== */}
      
      {/* Lớp 1: Ảnh gốc bị làm mờ và giảm độ bão hòa (Desaturate) */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center transition-all duration-700"
        style={{ 
          backgroundImage: `url(${backgroundImage})`,
           filter: 'blur(1px) saturate(110%) contrast(100%)', // Làm mờ sâu + giảm màu gắt
          transform: 'scale(1)' // Phóng to nhẹ để che viền mờ
        }}
      />

      {/* Lớp 2: Overlay màu Hồng Pastel/Trắng Sữa để tạo độ "Lì" (Matte) */}
<div className="absolute inset-0 z-10 bg-gradient-to-br 
  from-[#FEEFF2]/40 
  via-[#FFF9F7]/30 
  to-[#F7DDE7]/35 
  mix-blend-overlay" 
/>

      {/* Hiệu ứng tuyết rơi */}
      <Snowfall color="#FFF" snowflakeCount={80} style={{ zIndex: 15, opacity: 0.8 }} />

      {/* =================================================================== */}
      {/* ===== 💎 MAIN GLASS PANEL (Khung Kính Trung Tâm) 💎 ===== */}
      {/* =================================================================== */}
      <div
        className="
          relative z-20 w-full max-w-6xl 
          bg-white/40 backdrop-blur-xl
          border border-white/60
          rounded-[32px] shadow-[0_8px_32px_rgba(168,137,126,0.15)]
          p-6 sm:p-10
          flex flex-col gap-8
        "
      >
        {/* --- 1. Header --- */}
        <Header onChatClick={() => setChatVisible(true)} />

        {/* --- 2. SearchBar --- */}
        <div className="w-full max-w-3xl mx-auto transform hover:scale-[1.01] transition-transform">
          <SearchBar
            value={searchValue}
            onChange={setSearchValue}
            onSelect={handleSearchSelect}
            placeholder="Bạn muốn đi đâu hôm nay? 🌸"
          />
        </div>

        {/* --- 3. Gợi ý Địa điểm (Glass Cards) --- */}
        <div>
          <h2 className="font-bold mb-4 text-lg flex items-center gap-2 text-[#8E6E65]">
            <span className="opacity-80">📍</span> Gợi ý gần bạn
          </h2>

          {isLoading ? (
            <div className="text-center p-10 text-[#A8897E] animate-pulse">
              Đang tìm kiếm hương vị Nhật Bản...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {nearbyData.map((item) => (
                <NearbyCard
                  key={item.id}
                  {...item}
                  onClick={() => handleCardClick(item)}
                />
              ))}
            </div>
          )}
        </div>

        {/* --- 4. Menu Chính (New Design) --- */}
        <div>
          <h2 className="font-bold mb-4 text-lg flex items-center gap-2 text-[#8E6E65]">
            <span className="opacity-80">🎏</span> Khám phá
          </h2>
          <MainMenu />
        </div>
      </div> 
      {/* ==================== END PANEL ==================== */}

      {/* --- Chatbot (Floating) --- */}
      {!chatVisible && (
        <div
          className="fixed bottom-8 right-8 w-28 h-28 cursor-pointer z-50 animate-bounce-slow drop-shadow-xl hover:scale-110 transition-transform"
          onClick={() => setChatVisible(true)}
        >
          <img src={chatbotImage} alt="Chatbot" className="w-full h-full object-contain" />
        </div>
      )}
      {chatVisible && <ChatPopup onClose={() => setChatVisible(false)} />}
    </div>
  );
};

export default Home;