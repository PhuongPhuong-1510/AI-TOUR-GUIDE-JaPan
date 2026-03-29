// src/components/MenuCard.tsx
import React from "react";
import { LucideProps } from "lucide-react";

interface MenuCardProps {
  title: string;
  subtitle?: string; // Thêm prop cho dòng chữ thứ 2 (nếu có)
  icon?: any;
  color?: string; // Giữ lại để có thể custom nếu muốn
  onClick?: () => void; // Thêm prop onClick optional
  isActive?: boolean;
}

const MenuCard: React.FC<MenuCardProps> = ({
  title,
  subtitle,
  icon: Icon,
  color,
  onClick,
  isActive = false,
}) => {
  // Style mặc định mô phỏng theo ảnh: nền hồng nhạt, mờ, chữ màu sẫm
  const defaultStyle =
    "bg-rose-50/60 backdrop-blur-sm text-rose-900 hover:bg-rose-50/80";

  return (
    <div
      onClick={onClick}
      className={`
        relative overflow-hidden group cursor-pointer
        flex flex-row items-center justify-start px-4 py-3 gap-4
        rounded-2xl shadow-sm border border-white/20
        transition-all duration-300 hover:scale-[1.02] active:scale-95
        h-auto w-full
        ${
          isActive
            ? "bg-rose-500 text-white shadow-rose-200" // Style khi active
            : "bg-white/40 backdrop-blur-md text-slate-700 hover:bg-white/60" // Style mặc định kính mờ
        }
        ${color || ""}
      `}
    >
      {/* Icon nằm bên trái, có nền tròn nhẹ */}
      <div
        className={`p-2 rounded-full flex-shrink-0 ${
          isActive
            ? "bg-white/20 text-white"
            : "bg-rose-100 text-rose-500 group-hover:bg-rose-200"
        }`}
      >
        {Icon && <Icon size={20} />}
      </div>

      {/* Text nằm bên phải */}
      <div className="flex flex-col text-left">
        <span className="text-sm font-bold leading-tight">{title}</span>
        {subtitle && (
          <span
            className={`text-xs mt-0.5 ${
              isActive ? "text-white/80" : "text-slate-500"
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};

export default MenuCard;