import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Play, Pause, Music, Loader2, ChevronLeft } from 'lucide-react';
import { AudioMeta, searchMusicFromApple } from '../../services/contentService';

interface MusicPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (audio: AudioMeta) => void;
}

const MusicPickerModal: React.FC<MusicPickerModalProps> = ({ isOpen, onClose, onSelect }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [tracks, setTracks] = useState<AudioMeta[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- LOGIC TÌM KIẾM & RESET KHI ĐÓNG ---
  useEffect(() => {
    if (isOpen) {
      // Khi mở, nếu chưa có track nào thì tìm gợi ý
      if (tracks.length === 0) {
        handleSearch("");
      }
    } else {
      // Khi đóng, tắt nhạc và reset
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setPlayingId(null);
      // Không reset tracks và searchQuery để giữ trạng thái cho lần mở sau (tuỳ chọn)
    }
  }, [isOpen]);

  const handleSearch = async (query: string) => {
    setIsLoading(true);
    const data = await searchMusicFromApple(query);
    setTracks(data);
    setIsLoading(false);
  };

  // Debounce search
  useEffect(() => {
    if (!isOpen && searchQuery === '') return;
    const delayDebounceFn = setTimeout(() => {
      handleSearch(searchQuery);
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, isOpen]);

  // --- XỬ LÝ AUDIO ---
  const togglePlay = (track: AudioMeta) => {
    if (!audioRef.current || !track.url) return;
    if (playingId === track.trackId) {
      audioRef.current.pause();
      setPlayingId(null);
    } else {
      audioRef.current.src = track.url;
      audioRef.current.play();
      setPlayingId(track.trackId || null);
    }
  };

  const handleSelectTrack = (track: AudioMeta) => {
    if (audioRef.current) audioRef.current.pause();
    setPlayingId(null);
    onSelect(track);
    onClose();
  };

  const formatTime = (seconds?: number) => {
    if (!seconds) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // NẾU KHÔNG MỞ THÌ KHÔNG RENDER GÌ CẢ (Quan trọng để không chiếm chỗ)
  if (!isOpen) return null;

  return (
    // THAY ĐỔI LỚN Ở ĐÂY: Không còn fixed inset-0 bg-black nữa.
    // Nó là absolute để lấp đầy container cha (cột bên phải).
    <div className="absolute inset-0 z-[60] bg-white flex flex-col h-full w-full animate-slideUp">
      <audio ref={audioRef} onEnded={() => setPlayingId(null)} />

      {/* HEADER: Đổi nút X thành nút Back cho tinh tế */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-100 flex-shrink-0">
        <button onClick={onClose} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors text-gray-600">
          <ChevronLeft size={24} />
        </button>
        <h3 className="text-lg font-bold text-gray-900">Thêm âm thanh</h3>
      </div>

      {/* SEARCH BAR */}
      <div className="p-4 flex-shrink-0">
        <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#FF9EAA] transition-all">
          <Search size={18} className="text-gray-400" />
          <input 
            type="text" 
            placeholder="Tìm bài hát, nghệ sĩ..." 
            className="flex-1 bg-transparent border-none outline-none text-[15px] placeholder-gray-400 text-gray-900"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
             <X size={16} className="text-gray-400 cursor-pointer hover:text-gray-600" onClick={() => setSearchQuery('')} />
          )}
        </div>
      </div>

      {/* TRACK LIST */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 relative">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center pt-10 bg-white/80 z-10">
            <Loader2 className="animate-spin text-[#FF9EAA] mb-3" size={32} />
            <span className="text-sm text-gray-500 font-medium">Đang tải...</span>
          </div>
        ) : tracks.length === 0 ? (
          <div className="text-center text-gray-400 mt-10 text-sm">Không tìm thấy kết quả.</div>
        ) : (
          tracks.map((track) => {
            const isPlaying = playingId === track.trackId;
            return (
              <div key={track.trackId} className="flex items-center gap-3 p-2.5 hover:bg-gray-50 rounded-xl transition-colors group">
                
                {/* Thumbnail */}
                <div 
                  onClick={() => togglePlay(track)}
                  className="relative w-14 h-14 rounded-lg bg-gray-100 cursor-pointer overflow-hidden flex-shrink-0 border border-gray-200"
                >
                  {track.coverUrl ? (
                     <img src={track.coverUrl} alt="cover" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Music size={20} className="text-gray-400" />
                    </div>
                  )}

                  {/* Play Overlay */}
                  <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                     {isPlaying ? <Pause size={24} className="text-white fill-white" /> : <Play size={24} className="text-white fill-white ml-1" />}
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleSelectTrack(track)}>
                  <h4 className={`text-[14px] font-bold truncate ${isPlaying ? 'text-[#FF9EAA]' : 'text-gray-900'}`}>
                    {track.title}
                  </h4>
                  <p className="text-[12px] text-gray-500 truncate">
                    {track.artist} • {formatTime(track.duration)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default MusicPickerModal;