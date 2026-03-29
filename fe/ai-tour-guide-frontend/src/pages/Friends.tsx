import React, { useState } from 'react';
import { 
  Search, Bell, MessageCircle, MapPin, 
  UserPlus, UserCheck, Users, Sparkles, MoreHorizontal, 
  Loader2, Check, X // Import thêm icon cho logic
} from 'lucide-react';
import UserSearch from '../components/Friends/UserSearch';
// --- MOCK DATA ---
const INITIAL_REQUESTS = [
  { id: 1, name: "Phạm Minh Tuấn", avatar: "https://i.pravatar.cc/150?u=a042581f4e29026704d", mutualFriends: 12, role: "Travel Vlogger", time: "2 giờ trước" },
  { id: 2, name: "Hoàng Yến Chi", avatar: "https://i.pravatar.cc/150?u=a04258114e29026302d", mutualFriends: 5, role: "Local Guide", time: "1 ngày trước" }
];

const INITIAL_SUGGESTIONS = [
  { id: 11, name: "Trần Bảo", mutual: 3, location: "Tokyo, JP", avatar: "https://i.pravatar.cc/150?u=5" },
  { id: 12, name: "Ngô Thanh", mutual: 8, location: "Osaka, JP", avatar: "https://i.pravatar.cc/150?u=8" },
  { id: 13, name: "Lý Hải", mutual: 1, location: "Hà Nội, VN", avatar: "https://i.pravatar.cc/150?u=3" },
  { id: 14, name: "Kim Jisoo", mutual: 0, location: "Seoul, KR", avatar: "https://i.pravatar.cc/150?u=9" },
  { id: 15, name: "David Lu", mutual: 14, location: "Da Nang, VN", avatar: "https://i.pravatar.cc/150?u=12" },
  { id: 16, name: "Sarah K.", mutual: 2, location: "Kyoto, JP", avatar: "https://i.pravatar.cc/150?u=20" },
];

const ALL_FRIENDS = [
  { id: 101, name: "Nguyễn Thị Trang", status: "online", avatar: "https://i.pravatar.cc/150?u=a042581f4e29026024d" },
  { id: 102, name: "Lê Thu Hằng", status: "offline", lastSeen: "5p trước", avatar: "https://i.pravatar.cc/150?u=me" },
  { id: 103, name: "Trần Văn Nam", status: "online", avatar: "https://i.pravatar.cc/150?u=a04258a2462d826712d" },
  { id: 104, name: "Ngọc Ke", status: "offline", lastSeen: "1g trước", avatar: "https://i.pravatar.cc/150?u=124258a2462d826712d" },
];

// --- COMPONENTS ---
const SakuraBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-[#FFF5F7]">
    <div className="absolute inset-0 bg-gradient-to-br from-pink-50 via-white to-pink-100 opacity-80"></div>
    {[...Array(6)].map((_, i) => (
      <div key={i} className="absolute animate-float opacity-30" style={{ top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%`, animationDuration: `${15 + Math.random() * 20}s`, transform: `rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random()})` }}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="#FFB7C5"><path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" /></svg>
      </div>
    ))}
  </div>
);

const Navbar = () => (
  <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-pink-100 shadow-sm px-4 py-3 mb-4">
    <div className="max-w-6xl mx-auto flex items-center justify-between">
      <div className="flex items-center gap-2 text-[#FF9EAA]">
         <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" /></svg>
      </div>
      {/* --- THANH TÌM KIẾM MỚI (Đã thay thế) --- */}
<div className="w-full max-w-md mx-4 z-50">
  <UserSearch />
</div>
      <div className="flex items-center gap-3">
        <button className="p-2 bg-white rounded-full text-gray-500 hover:text-[#FF9EAA] border border-gray-100 hover:shadow-md transition-all"><Bell size={20} /></button>
      </div>
    </div>
  </nav>
);

const EmptyState = ({ message }: { message: string }) => (
  <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 border border-dashed border-gray-200">
       <Users size={32} className="text-gray-300" />
    </div>
    <p className="text-sm font-medium">{message}</p>
  </div>
);

// --- MAIN COMPONENT ---
export default function FriendsPage() {
  const [activeTab, setActiveTab] = useState<'kham-pha' | 'ban-be'>('kham-pha');
  
  // --- STATE LOGIC ---
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [processing, setProcessing] = useState<number[]>([]); // ID đang loading
  const [sentRequests, setSentRequests] = useState<number[]>([]); // ID đã gửi lời mời

  // --- HANDLERS ---
  const handleAddFriend = (id: number) => {
    setProcessing(prev => [...prev, id]); 
    setTimeout(() => {
      setProcessing(prev => prev.filter(pid => pid !== id)); 
      setSentRequests(prev => [...prev, id]); 
    }, 1000); // Giả lập delay 1s
  };

  const handleAcceptRequest = (id: number) => {
    setProcessing(prev => [...prev, id]);
    setTimeout(() => {
      setProcessing(prev => prev.filter(pid => pid !== id));
      setRequests(prev => prev.filter(req => req.id !== id)); // Xóa khỏi list request
    }, 800);
  };

  const handleRejectRequest = (id: number) => {
    setRequests(prev => prev.filter(req => req.id !== id)); // Xóa ngay lập tức
  };

  return (
    <div className="relative min-h-screen w-full font-sans bg-[#FAFAFA]">
      <SakuraBackground />
      <Navbar />

      {/* --- MENU MOBILE (Chỉ hiện trên mobile) --- */}
      <div className="md:hidden px-4 mb-4 sticky top-[70px] z-30 max-w-6xl mx-auto">
        <div className="bg-white/90 backdrop-blur-md rounded-xl shadow-sm p-1 flex gap-1 border border-gray-100">
          {[
            { id: 'kham-pha', label: 'Khám phá', icon: <Users size={16}/> },
            { id: 'ban-be', label: 'Bạn bè', icon: <UserCheck size={16}/> }
          ].map((item) => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === item.id 
                ? 'bg-[#FFF0F5] text-[#FF9EAA] shadow-sm font-bold' 
                : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto w-full px-4 grid grid-cols-1 md:grid-cols-12 gap-6 pb-20">
        
        {/* --- LEFT SIDEBAR (Sticky Sidebar) --- */}
        <div className="md:col-span-3 space-y-4 hidden md:block sticky top-24 h-fit">
           <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-800 mb-4 px-2 text-lg">Bạn bè</h3>
              <ul className="space-y-1">
                {[
                  { id: 'kham-pha', label: 'Khám phá', icon: <Users size={20}/> },
                  { id: 'ban-be', label: 'Tất cả bạn bè', icon: <UserCheck size={20}/> }
                ].map((item) => (
                  <li key={item.id}>
                    <button 
                      onClick={() => setActiveTab(item.id as any)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                        activeTab === item.id 
                        ? 'bg-[#FFF0F5] text-[#FF9EAA] font-bold' 
                        : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                      }`}
                    >
                      {item.icon} {item.label}
                    </button>
                  </li>
                ))}
                <li>
                   <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-500 hover:bg-gray-50 transition-all font-medium">
                    <UserPlus size={20} /> Lời mời kết bạn
                    {requests.length > 0 && (
                      <span className="ml-auto bg-[#FF4757] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm shadow-red-200">{requests.length}</span>
                    )}
                  </button>
                </li>
              </ul>
           </div>

           <div className="bg-gradient-to-br from-[#FF9EAA] to-[#FF7096] rounded-2xl p-6 text-white shadow-lg shadow-pink-200 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/20 rounded-full -mr-10 -mt-10 blur-xl"></div>
              <h4 className="font-bold text-lg relative z-10 mb-1">Mời bạn bè</h4>
              <p className="text-pink-50 text-xs mb-4 relative z-10 leading-relaxed">Nhận ngay huy hiệu hoa anh đào giới hạn!</p>
              <button className="w-full bg-white text-[#FF9EAA] text-sm font-bold py-2.5 rounded-xl shadow-sm relative z-10 hover:bg-pink-50 transition-colors">Sao chép link</button>
              <Sparkles className="absolute bottom-2 right-2 w-16 h-16 text-white/20 group-hover:rotate-12 transition-transform duration-500" />
           </div>
        </div>

        {/* --- MAIN CONTENT --- */}
        <div className="md:col-span-9">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 min-h-[600px]">

            {activeTab === 'kham-pha' && (
              <div className="animate-fadeIn space-y-10">
                
                {/* 1. LỜI MỜI KẾT BẠN */}
                <section>
                  <div className="flex items-center justify-between mb-5 px-1">
                    <div className="flex items-center gap-2">
                       <span className="text-[#FF9EAA] p-1.5 bg-pink-50 rounded-lg"><UserPlus size={20}/></span>
                       <h2 className="text-lg font-bold text-gray-800">Lời mời kết bạn</h2>
                       <span className="text-[#FF9EAA] font-bold text-xs bg-[#FFF0F5] border border-[#FF9EAA]/20 px-2 py-0.5 rounded-full">{requests.length}</span>
                    </div>
                  </div>

                  {requests.length === 0 ? (
                    <EmptyState message="Không có lời mời kết bạn nào." />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {requests.map(req => (
                        <div key={req.id} className="group bg-white border border-gray-100 hover:border-pink-200 rounded-2xl p-4 flex gap-4 transition-all hover:shadow-[0_4px_20px_rgba(255,158,170,0.15)]">
                           <img src={req.avatar} alt={req.name} className="w-20 h-20 rounded-2xl object-cover shadow-sm" />
                           <div className="flex-1 flex flex-col justify-center">
                              <h4 className="font-bold text-gray-800 text-lg leading-tight group-hover:text-[#FF9EAA] transition-colors">{req.name}</h4>
                              <p className="text-gray-400 text-xs mt-1 mb-3">{req.mutualFriends} bạn chung</p>
                              
                              <div className="flex gap-2">
                                 <button 
                                   onClick={() => handleAcceptRequest(req.id)}
                                   disabled={processing.includes(req.id)}
                                   className="flex-1 bg-[#FF9EAA] hover:bg-[#ff8fab] disabled:bg-[#FF9EAA]/70 text-white text-xs font-bold py-2 rounded-xl transition-all shadow-sm shadow-pink-100 flex items-center justify-center gap-2"
                                 >
                                    {processing.includes(req.id) ? <Loader2 size={14} className="animate-spin"/> : "Đồng ý"}
                                 </button>
                                 <button 
                                   onClick={() => handleRejectRequest(req.id)}
                                   disabled={processing.includes(req.id)}
                                   className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-500 text-xs font-bold py-2 rounded-xl transition-colors"
                                 >
                                   Xóa
                                 </button>
                              </div>
                           </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 2. GỢI Ý KẾT BẠN */}
                <section>
                   <div className="flex items-center justify-between mb-5 px-1">
                      <div className="flex items-center gap-2">
                         <span className="text-[#FF9EAA] p-1.5 bg-pink-50 rounded-lg"><Sparkles size={20}/></span>
                         <h2 className="text-lg font-bold text-gray-800">Gợi ý kết bạn</h2>
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-5">
                     {INITIAL_SUGGESTIONS.map(user => {
                        const isSent = sentRequests.includes(user.id);
                        const isLoading = processing.includes(user.id);
                        
                        return (
                          <div key={user.id} className="bg-white border border-gray-100 rounded-2xl p-4 flex flex-col items-center text-center hover:border-pink-200 hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300 group relative overflow-hidden">
                             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#FF9EAA] to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                             
                             <div className="relative mb-3 mt-2">
                                <img src={user.avatar} alt={user.name} className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-[0_4px_12px_rgba(0,0,0,0.08)] group-hover:scale-105 transition-transform" />
                                <div className="absolute bottom-0 right-0 bg-white p-1 rounded-full shadow-sm border border-gray-50">
                                   <MapPin size={12} className="text-[#FF9EAA]" />
                                </div>
                             </div>
                             <h4 className="font-bold text-gray-800 text-sm mb-0.5">{user.name}</h4>
                             <p className="text-xs text-gray-400 mb-4">{user.location}</p>
                             
                             <button 
                                onClick={() => handleAddFriend(user.id)}
                                disabled={isSent || isLoading}
                                className={`w-full mt-auto font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 
                                  ${isSent 
                                    ? 'bg-gray-100 text-gray-400 cursor-default' 
                                    : 'bg-[#FFF0F5] hover:bg-[#FF9EAA] text-[#FF9EAA] hover:text-white'
                                  }`}
                             >
                                {isLoading ? (
                                   <Loader2 size={14} className="animate-spin" /> 
                                ) : isSent ? (
                                   <><Check size={14} /> Đã gửi</>
                                ) : (
                                   <><UserPlus size={14} /> Thêm bạn</>
                                )}
                             </button>
                          </div>
                        );
                     })}
                   </div>
                </section>
              </div>
            )}

            {activeTab === 'ban-be' && (
               <div className="animate-fadeIn">
                  <div className="flex items-center justify-between mb-5 px-1">
                     <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-gray-800">Tất cả bạn bè</h2>
                        <span className="text-gray-400 text-sm">({ALL_FRIENDS.length})</span>
                     </div>
                  </div>

                  <div className="relative mb-6">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                     <input type="text" placeholder="Tìm kiếm bạn bè..." className="w-full bg-gray-50 border border-gray-100 rounded-xl pl-10 pr-4 py-3 outline-none focus:border-[#FF9EAA] text-sm transition-all" />
                  </div>

                  {ALL_FRIENDS.length === 0 ? (
                     <EmptyState message="Chưa có bạn bè nào." />
                  ) : (
                    <div className="grid grid-cols-1 gap-2">
                       {ALL_FRIENDS.map((friend) => (
                         <div key={friend.id} className="group p-3 flex items-center justify-between rounded-xl hover:bg-[#FFF5F7] transition-colors border border-transparent hover:border-pink-100 cursor-pointer">
                            <div className="flex items-center gap-4">
                               <div className="relative">
                                  <img src={friend.avatar} alt={friend.name} className="w-12 h-12 rounded-full object-cover border border-white shadow-sm" />
                                  {friend.status === 'online' && <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#2ED573] rounded-full border-2 border-white"></div>}
                               </div>
                               <div>
                                  <h4 className="font-bold text-gray-800 text-sm group-hover:text-[#FF9EAA] transition-colors">{friend.name}</h4>
                                  <p className="text-xs text-gray-400 font-medium mt-0.5">
                                     {friend.status === 'online' ? <span className="text-[#2ED573]">Đang hoạt động</span> : `Truy cập ${friend.lastSeen}`}
                                  </p>
                               </div>
                            </div>
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                               <button className="p-2 bg-white text-[#FF9EAA] hover:bg-[#FF9EAA] hover:text-white rounded-xl shadow-sm transition-all">
                                  <MessageCircle size={18} />
                               </button>
                                <button className="p-2 bg-white text-gray-400 hover:text-gray-600 rounded-xl transition-colors">
                                  <MoreHorizontal size={18} />
                               </button>
                            </div>
                         </div>
                       ))}
                    </div>
                  )}
               </div>
            )}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes float {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          10% { opacity: 0.6; }
          100% { transform: translateY(110vh) rotate(360deg); opacity: 0; }
        }
        .animate-float {
          animation-name: float;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
}