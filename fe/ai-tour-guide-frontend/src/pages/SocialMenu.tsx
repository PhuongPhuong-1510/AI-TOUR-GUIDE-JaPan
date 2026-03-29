import React, { useState, useEffect } from 'react';
import { 
  Home, Users, MessageCircle, User, Grid, 
  Calendar, Newspaper, Heart, Settings, 
  ChevronRight, Bell, Map
} from 'lucide-react';
import {  useSearchParams } from 'react-router-dom';
import { useNavigate,useLocation } from 'react-router-dom';

// 1. IMPORT ProfilePage
import ProfilePage from './Profile'; 
import FriendsPage from './Friends'; 
import ChatPage from './Chat'; 
import FeedPage from './Feed';






// --- TRANG MENU TIỆN ÍCH (Responsive) ---
const UtilitiesMenu = () => {
  return (
    <div className="animate-fadeIn pb-32 pt-6 px-4 md:px-0">
      {/* Header Menu */}
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl md:text-3xl font-serif font-bold text-gray-800">Tiện ích & Khám phá</h2>
        <div className="bg-white p-2.5 rounded-full shadow-sm cursor-pointer hover:bg-gray-50 transition-colors">
           <Settings size={24} className="text-gray-500" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* 1. Lịch trình thông minh (Lớn nhất) */}
        <div className="lg:col-span-2 bg-gradient-to-r from-[#FF9EAA] to-[#FFB7C5] rounded-[32px] p-8 text-white shadow-xl shadow-pink-200 relative overflow-hidden group cursor-pointer transition-transform hover:scale-[1.01]">
           <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <div className="flex justify-between items-start mb-4">
                   <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
                      <Calendar size={32} />
                   </div>
                   <span className="bg-white text-[#FF9EAA] text-xs font-bold px-3 py-1.5 rounded-full shadow-sm uppercase tracking-wider">AI Powered</span>
                </div>
                <h3 className="text-2xl md:text-3xl font-bold mb-2">Lịch trình thông minh</h3>
                <p className="text-base opacity-90 font-medium max-w-md">Tự động gợi ý điểm đến, nhà hàng và khách sạn dựa trên sở thích và ngân sách của bạn.</p>
              </div>
              <div className="mt-8">
                <button className="bg-white text-[#FF9EAA] text-sm md:text-base font-bold px-6 py-3 rounded-xl shadow-md group-hover:shadow-lg transition-all hover:bg-gray-50">
                   Tạo lịch trình ngay
                </button>
              </div>
           </div>
           {/* Decor */}
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:scale-110 transition-transform duration-700"></div>
           <Map className="absolute bottom-8 right-8 opacity-20 w-32 h-32 transform rotate-12 group-hover:rotate-0 transition-transform duration-700" />
        </div>

        {/* 2. Grid Chức năng nhỏ bên cạnh */}
        <div className="flex flex-col gap-6">
           <div className="flex-1 bg-white/60 backdrop-blur-md border border-white/60 p-6 rounded-[32px] shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-center">
              <div className="flex items-center gap-4 mb-2">
                <div className="bg-blue-100 w-12 h-12 rounded-2xl flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                   <Newspaper size={24} />
                </div>
                <h3 className="font-bold text-gray-700 text-lg">Tin tức du lịch</h3>
              </div>
              <p className="text-sm text-gray-500 pl-1">Cập nhật lễ hội & sự kiện hot.</p>
           </div>

           <div className="flex-1 bg-white/60 backdrop-blur-md border border-white/60 p-6 rounded-[32px] shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-center">
              <div className="flex items-center gap-4 mb-2">
                <div className="bg-red-100 w-12 h-12 rounded-2xl flex items-center justify-center text-red-500 group-hover:scale-110 transition-transform">
                   <Heart size={24} />
                </div>
                <h3 className="font-bold text-gray-700 text-lg">Đã lưu</h3>
              </div>
              <p className="text-sm text-gray-500 pl-1">Điểm đến yêu thích của bạn.</p>
           </div>
        </div>
      </div>

      {/* 3. Lối tắt nhanh - Layout ngang trên Desktop */}
      <h3 className="font-bold text-gray-700 mb-4 px-1 text-sm uppercase tracking-wider opacity-60">Lối tắt</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         <div className="flex items-center justify-between p-5 bg-white/50 border border-white rounded-[24px] cursor-pointer hover:bg-white/80 transition-colors shadow-sm">
            <div className="flex items-center gap-4">
               <div className="bg-purple-100 p-3 rounded-2xl text-purple-500"><Users size={20} /></div>
               <div>
                  <h4 className="font-bold text-gray-800 text-base">Nhóm của tôi</h4>
                  <p className="text-sm text-gray-500">2 nhóm đang hoạt động</p>
               </div>
            </div>
            <ChevronRight size={20} className="text-gray-400" />
         </div>
         
         <div className="flex items-center justify-between p-5 bg-white/50 border border-white rounded-[24px] cursor-pointer hover:bg-white/80 transition-colors shadow-sm">
            <div className="flex items-center gap-4">
               <div className="bg-orange-100 p-3 rounded-2xl text-orange-500"><Bell size={20} /></div>
               <div>
                  <h4 className="font-bold text-gray-800 text-base">Thông báo</h4>
                  <p className="text-sm text-gray-500">Cài đặt nhận tin</p>
               </div>
            </div>
            <ChevronRight size={20} className="text-gray-400" />
         </div>
      </div>
    </div>
  );
};

// --- COMPONENT CHÍNH: THANH ĐIỀU HƯỚNG ---
export default function AppNavigation() {
  const navigate = useNavigate();
  
  // 2. DÙNG useSearchParams THAY CHO useState & localStorage
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Lấy tab từ URL (ví dụ: ?tab=feed), nếu URL trống thì mặc định là 'menu'
  const activeTab = searchParams.get('tab') || 'menu';

  // Hàm chuyển tab: Cập nhật thẳng lên URL
  const handleTabChange = (newTab: string) => {
    searchParams.set('tab', newTab);
    setSearchParams(searchParams);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'feed': return <FeedPage />;
      case 'friends': return <FriendsPage />;
      case 'chat': return <ChatPage />;
      case 'menu': return <UtilitiesMenu />;
      case 'profile': return <ProfilePage />; 
      // Đề phòng trường hợp ai đó gõ bậy bạ lên URL thì cho về menu
      default: return <UtilitiesMenu />; 
     }
  };

  return (
    <div className="relative min-h-screen w-full font-sans bg-[#FFF0F5]/30 flex flex-col items-center text-gray-800">
      
      {/* Background Hoa Anh Đào */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-gradient-to-b from-[#FFF0F5] via-[#FFF5F7] to-[#FFE4E1]">
         {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="absolute animate-float opacity-30"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDuration: `${10 + Math.random() * 20}s`,
              transform: `rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random()})`
            }}
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="#FFB7C5">
              <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
            </svg>
          </div>
        ))}
      </div>

      {/* --- VÙNG NỘI DUNG CHÍNH (THAY ĐỔI: max-w-5xl thay vì max-w-md) --- */}
      <div className="relative z-10 w-full max-w-5xl flex-1 flex flex-col p-0 md:p-6 lg:p-8">
        <div className="flex-1 w-full mx-auto">
           {renderContent()}
        </div>

        {/* --- BOTTOM NAVIGATION BAR --- */}
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 w-full px-4 max-w-md md:max-w-lg">
           <div className="bg-white/80 backdrop-blur-2xl border border-white/50 shadow-2xl shadow-pink-100/50 rounded-[32px] px-6 py-4 flex justify-between items-center transition-all hover:bg-white/90">
             
             {/* 1. Trang chủ (Feed) */}
            <button 
              onClick={() => handleTabChange('feed')} // <--- SỬA THÀNH handleTabChange
              className={`group flex flex-col items-center gap-1 transition-all active:scale-90 ${
                activeTab === 'feed' ? 'text-[#FF9EAA]' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
               <div className="relative">
                  <Home size={26} strokeWidth={activeTab === 'feed' ? 2.5 : 2} className="group-hover:-translate-y-1 transition-transform duration-300" />
               </div>
            </button>

             {/* 2. Bạn bè */}
             <button 
               onClick={() => handleTabChange('friends')} // <--- SỬA Ở ĐÂY
               className={`group flex flex-col items-center gap-1 transition-all active:scale-90 ${activeTab === 'friends' ? 'text-[#FF9EAA]' : 'text-gray-400 hover:text-gray-600'}`}
             >
                <div className="relative">
                   <Users size={26} strokeWidth={activeTab === 'friends' ? 2.5 : 2} className="group-hover:-translate-y-1 transition-transform duration-300" />
                </div>
             </button>

             {/* 3. Tiện ích */}
             <button 
               onClick={() => handleTabChange('menu')} // <--- SỬA Ở ĐÂY
               className={`flex flex-col items-center justify-center -mt-12 w-16 h-16 rounded-full shadow-lg shadow-pink-200 border-[5px] border-[#FFF5F7] transition-transform hover:scale-110 active:scale-95 ${
                  activeTab === 'menu' ? 'bg-[#FF9EAA] text-white' : 'bg-white text-[#FF9EAA]'
               }`}
             >
                <Grid size={28} strokeWidth={2.5} />
             </button>

             {/* 4. Tin nhắn */}
             <button 
               onClick={() => handleTabChange('chat')} // <--- SỬA Ở ĐÂY
               className={`group flex flex-col items-center gap-1 transition-all active:scale-90 ${activeTab === 'chat' ? 'text-[#FF9EAA]' : 'text-gray-400 hover:text-gray-600'}`}
             >
                <div className="relative">
                   <MessageCircle size={26} strokeWidth={activeTab === 'chat' ? 2.5 : 2} className="group-hover:-translate-y-1 transition-transform duration-300" />
                </div>
             </button>

             {/* 5. Cá nhân */}
             <button 
               onClick={() => handleTabChange('profile')} // <--- SỬA Ở ĐÂY
               className={`group flex flex-col items-center gap-1 transition-all active:scale-90 ${activeTab === 'profile' ? 'text-[#FF9EAA]' : 'text-gray-400 hover:text-gray-600'}`}
             >
                <User size={26} strokeWidth={activeTab === 'profile' ? 2.5 : 2} className="group-hover:-translate-y-1 transition-transform duration-300" />
             </button>

           </div>
        </div>

      </div>
      
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
        @keyframes float {
          0% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(10deg); }
          100% { transform: translateY(0) rotate(0deg); }
        }
        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
}