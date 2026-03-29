import React from 'react';
import SearchBar from "../../components/SearchBar";
import bgImage from "../../assets/new.png";

interface HeroSectionProps {
    searchValue: string;
    setSearchValue: (value: string) => void;
    onSearch: () => void;
    currentCity?: string;
    onExplore: () => void;
}

// 👇 1. Bổ sung currentCity vào đây để nhận dữ liệu từ cha truyền xuống
const HeroSection: React.FC<HeroSectionProps> = ({ searchValue, setSearchValue, onSearch, currentCity ,onExplore}) => {
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            onSearch();
        }
    };

    return (
        <div className="relative w-full max-w-full mx-auto rounded-2xl overflow-hidden mb-5" style={{ height: '480px' }}>
            <img src={bgImage} alt="Background" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/30 to-white"></div>
            <div className="absolute inset-0 flex flex-col justify-start items-start px-8 py-6 md:px-16 md:py-12 gap-4">
                <div className="w-[320px] md:w-[400px]">
                    <SearchBar
                        value={searchValue}
                        onChange={setSearchValue}
                        onSelect={() => {}}
                        placeholder="Tìm địa điểm, văn hóa, sự kiện..."
                        onKeyDown={handleKeyDown} // Để bấm Enter thì tìm
    onSearch={onSearch}       // Để bấm nút kính lúp thì tìm
    enableSuggestions={false}
                    />
                </div>
                <h2 className="text-4xl md:text-5xl font-serif font-medium text-slate-800 leading-tight max-w-2xl mt-4">
                    Khám phá Nhật Bản <br />
                    theo cách của bạn
                </h2>
                
                {/* 👇 2. Sửa đoạn này: Thay chữ "Tokyo" bằng biến {currentCity} */}
                <p className="text-slate-500 mb-6 text-lg max-w-xl">
                    Bạn đang ở <span className="text-rose-0">{currentCity || "Nhật Bản"}</span> — muốn xem sự kiện gần đây?
                </p>

               <button 
                    onClick={onExplore} 
                    className="bg-gradient-to-r from-pink-300 to-pink-400 hover:from-pink-400 hover:to-pink-500 text-white font-semibold py-3 px-10 rounded-full shadow-lg shadow-pink-200 transform hover:-translate-y-0.5 transition duration-300"
                >
                    Khám phá ngay
                </button>
            </div>
        </div>
    );
};

export default HeroSection;