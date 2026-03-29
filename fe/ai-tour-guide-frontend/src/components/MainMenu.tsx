import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  CalendarCheck,
  Newspaper,
  Settings,
  Users,
  MessageCircle,
  ArrowRight,
  Sparkles,
  Handshake,
  CircleDot,
} from "lucide-react";

// --- 1. COMPONENT: SAKURA CARD (Thẻ Menu) ---
interface MenuCardProps {
  title: string;
  subtitle: string;
  icon: any;
  onClick?: () => void;
}

const MenuCard: React.FC<MenuCardProps> = ({
  title,
  subtitle,
  icon: Icon,
  onClick,
}) => {
  
  return (
    <div
      onClick={onClick}
      className="
        group relative overflow-hidden cursor-pointer
        flex flex-col items-start justify-center p-5
        bg-white/30 backdrop-blur-md
        border border-white/50
        hover:border-white/80
        rounded-[24px]
        shadow-[0_4px_20px_rgba(251,233,236,0.2)]
        hover:shadow-[0_8px_30px_rgba(255,182,193,0.3)]
        transition-all duration-300 transform hover:-translate-y-1
      "
    >
      {/* Hiệu ứng Glow nền khi hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#FFF9F7]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Icon Pastel */}
      <div className="relative mb-3 p-3 rounded-2xl bg-[#FFF0F3] shadow-sm text-[#E48BA2] group-hover:text-[#F06292] group-hover:scale-110 transition-all duration-300">
        <Icon size={22} strokeWidth={1.5} />
      </div>



      {/* Typography */}
      <div className="relative z-10">
        <h3 className="text-[#8E6E65] font-bold text-[15px] leading-tight mb-1 group-hover:text-[#7A5C55] transition-colors">
          {title}
        </h3>
        <p className="text-[#A8897E]/70 text-xs font-medium font-sans">
          {subtitle}
        </p>
      </div>
    </div>
  );
};

// --- 2. COMPONENT: SOCIAL FEED ITEM ---
const FeedItem = ({
  name,
  action,
  avatarColor,
}: {
  name: string;
  action: string;
  avatarColor: string;
}) => (
  <div className="flex items-start gap-3 p-3 rounded-2xl hover:bg-white/40 transition-colors cursor-pointer group border border-transparent hover:border-white/30">
    <div
      className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-sm ${avatarColor} opacity-90`}
    >
      {name.charAt(0)}
    </div>

    <div className="flex-1 min-w-0 pt-0.5">
      <p className="text-sm font-semibold text-[#8E6E65] truncate flex items-center gap-2">
        {name}
        <span className="text-[10px] font-normal text-[#BCAAA4] bg-white/50 px-1.5 py-0.5 rounded-md">
          vừa xong
        </span>
      </p>
      <p className="text-xs text-[#9D8179] mt-0.5 line-clamp-1 group-hover:text-[#8E6E65]">
        {action}
      </p>
    </div>
  </div>
);

// --- 3. MAIN LAYOUT ---
const MainMenu: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-full items-stretch">

        {/* === CỘT TRÁI === */}
        <div className="md:col-span-5 grid grid-cols-2 gap-4 h-full content-start">
          <MenuCard
            title="Lịch trình"
            subtitle="Kế hoạch Tokyo"
            icon={CalendarCheck}
            onClick={() => navigate("/lich-trinh")}
          />
          <MenuCard
            title="Tin tức"
            subtitle="Lễ hội mùa xuân"
            icon={Newspaper}
            onClick={() => navigate("/new")}
          />
          <MenuCard
            title="Yêu thích"
            subtitle="12 điểm đã lưu"
            icon={Heart}
            onClick={() => navigate("/favorites")}
          />
          <MenuCard
            title="Tài khoản"
            subtitle="Cài đặt ứng dụng"
            icon={Settings}
            onClick={() => navigate("/settings")}
          />
        </div>

        {/* === CỘT PHẢI (SOCIAL HUB) === */}
        <div className="md:col-span-7 h-full">
          <div className="h-full min-h-[300px] bg-[#FFF9F7]/30 backdrop-blur-xl border border-white/50 rounded-[32px] p-6 shadow-[0_8px_32px_rgba(255,228,232,0.25)] flex flex-col relative overflow-hidden">

            {/* Decor Pastel */}
            <div className="absolute top-[-20%] right-[-10%] w-48 h-48 bg-[#FBE9EC] rounded-full mix-blend-multiply filter blur-[50px] opacity-60 animate-pulse"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-40 h-40 bg-[#F3E5F5] rounded-full mix-blend-multiply filter blur-[40px] opacity-50"></div>

            {/* Header */}
            <div className="flex justify-between items-center mb-5 relative z-10">
              <div className="flex items-center gap-2">
                <div className="bg-white/60 p-2 rounded-xl text-[#E4A0B0] shadow-sm backdrop-blur-md">
                  <Handshake size={18} strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-[#8E6E65] font-bold text-lg leading-none">Cộng đồng</h3>
                  <p className="text-[#BCAAA4] text-xs mt-1">Khám phá Tokyo qua ảnh</p>
                </div>
              </div>

              <div className="bg-white/40 px-3 py-1 rounded-full border border-white/60 backdrop-blur-md">
                <span className="text-[10px] font-bold text-[#E4A0B0] tracking-wider uppercase flex items-center gap-1">
                  <CircleDot size={10} className="text-[#E4A0B0]" />
                  Live
                </span>
              </div>
            </div>

            {/* Feed */}
            <div className="flex-1 flex flex-col gap-2 relative z-10">
              <FeedItem
                name="Minh Anh"
                avatarColor="bg-[#AECBFA]"
                action="Check-in tại Hoàng Cung 🏯"
              />
              <FeedItem
                name="Thảo Chi"
                avatarColor="bg-[#F48FB1]"
                action="Mì Ramen Ichiran đỉnh của chóp! 🍜"
              />
              <FeedItem
                name="Hoàng Nam"
                avatarColor="bg-[#A5D6A7]"
                action="Tìm bạn đi Akihabara chiều nay 👋"
              />
            </div>

            {/* CTA Button */}
            <div className="mt-4 relative z-10">
              <button
                // ĐỔI "/social" THÀNH "/social?tab=feed" ĐỂ BAY THẲNG VÀO TRANG CHỦ BÀI VIẾT
                onClick={() => navigate("/social?tab=feed")} 
                className="
                  w-full py-3.5 rounded-2xl
                  bg-white/60 hover:bg-white/80
                  border border-white/60
                  text-[#A8897E] font-bold text-sm
                  shadow-sm hover:shadow-[0_4px_15px_rgba(255,228,232,0.6)]
                  transition-all duration-300
                  flex items-center justify-center gap-2 group
                "
              >
                <MessageCircle size={18} strokeWidth={2} className="text-[#D4A5A5] group-hover:text-[#A8897E] transition-colors" />
                Kết nối cộng đồng
                <ArrowRight size={16} className="text-[#D4A5A5] group-hover:translate-x-1 transition-transform group-hover:text-[#A8897E]" />
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default MainMenu;
