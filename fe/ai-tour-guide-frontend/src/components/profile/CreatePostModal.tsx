import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, MapPin, ChevronDown, Globe, Users, Lock, Smile, Hash, AtSign, ChevronLeft, Music } from 'lucide-react';
import { UserProfileData } from '../../services/userService';
import { AudioMeta } from '../../services/contentService';
import MusicPickerModal from './MusicPickerModal';
import LocationPicker from './LocationPicker';
interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: File | null;
  currentUser: any;
  userData: UserProfileData | null;
  onConfirm: (caption: string, audio: AudioMeta | null, location: string, privacy: 'public' | 'friends' | 'private') => Promise<void>;
}

const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen, onClose, file, currentUser, userData, onConfirm
}) => {
  const [caption, setCaption] = useState('');
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>('public');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [selectedAudio, setSelectedAudio] = useState<AudioMeta | null>(null);
  const [showMusicPicker, setShowMusicPicker] = useState(false);

  // 1. THÊM REF ĐỂ QUẢN LÝ NHẠC NỀN TRONG LÚC ĐĂNG BÀI
  const mainAudioRef = useRef<HTMLAudioElement>(null);

  const [location, setLocation] = useState('');

  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  const privacyOptions = [
    { value: 'public', label: 'Mọi người', icon: <Globe size={14} /> },
    { value: 'friends', label: 'Bạn bè', icon: <Users size={14} /> },
    { value: 'private', label: 'Chỉ mình tôi', icon: <Lock size={14} /> },
  ] as const;

  const displayInfo = {
    avatar: userData?.photoURL || currentUser?.photoURL || "https://i.pravatar.cc/150",
    name: userData?.fullName || currentUser?.displayName || "Người dùng"
  };

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file]);

  useEffect(() => {
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    } else {
      setCaption('');
      setLocation('');
      setSelectedAudio(null);
      setShowMusicPicker(false);
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    };
  }, [isOpen]);

  // 2. LOGIC ĐIỀU KHIỂN NHẠC NỀN THÔNG MINH
  useEffect(() => {
    if (mainAudioRef.current) {
      if (showMusicPicker) {
        // Nếu đang mở bảng chọn nhạc -> Tạm dừng nhạc nền để nghe thử bài khác
        mainAudioRef.current.pause();
      } else if (selectedAudio) {
        // Nếu đóng bảng chọn nhạc và đã có bài hát -> Phát nhạc nền vòng lặp
        mainAudioRef.current.play().catch(e => console.log("Auto-play bị chặn:", e));
      }
    }
  }, [showMusicPicker, selectedAudio]);

  if (!isOpen || !file) return null;

  const handlePost = async () => {
    if (isUploading) return;
    setIsUploading(true);
    try {
      // Truyền thêm biến privacy vào hàm onConfirm
      await onConfirm(caption, selectedAudio, location, privacy);
      setCaption('');
      setSelectedAudio(null);
      setPrivacy('public'); // Reset về mặc định sau khi đăng
      onClose();
    } catch (error) {
      console.error("Lỗi khi đăng bài:", error);
    } finally {
      setIsUploading(false);
    }

  };
  if (!isOpen || !file) return null;

  const isVideo = file.type.startsWith('video/');

  return (
<div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4 animate-fadeIn">
      {/* 3. THẺ AUDIO ẨN CHỊU TRÁCH NHIỆM PHÁT NHẠC */}
      {selectedAudio && (
        <audio
          ref={mainAudioRef}
          src={selectedAudio.url}
          loop
          autoPlay
          className="hidden"
        />
      )}

      <button
        onClick={onClose}
        disabled={isUploading}
        className="absolute top-4 right-4 p-2 bg-white text-[#FF9EAA] hover:bg-pink-50 rounded-full shadow-lg transition-all z-50 hover:rotate-90 duration-300 cursor-pointer"
      >
        <X size={28} strokeWidth={2} />
      </button>

      <div className="flex flex-col md:flex-row w-full max-w-5xl max-h-[90vh] h-auto bg-white rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(255,158,170,0.3)] relative">

        {/* === LEFT: PREVIEW AREA === */}
        <div className="flex-1 bg-gradient-to-br from-pink-50 to-white relative flex items-center justify-center p-6 min-h-[300px] md:min-h-[500px]">
          <div className="relative w-full h-full flex items-center justify-center rounded-2xl overflow-hidden shadow-sm border border-pink-100 bg-white/50">

            {/* Nút Chọn Nhạc */}
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20">
              <div className={`
                flex items-center rounded-full transition-all duration-300 shadow-lg shadow-black/20
                backdrop-blur-md border border-white/20 group hover:scale-105 cursor-pointer
                ${selectedAudio ? 'bg-black/60' : 'bg-black/40 hover:bg-black/60'}
              `}>
                <div
                  onClick={() => setShowMusicPicker(true)}
                  className="flex items-center gap-2 px-4 py-2 text-white/90 group-hover:text-white"
                >
                  {selectedAudio ? (
                    <Music size={14} className="text-[#FF9EAA] animate-pulse" />
                  ) : (
                    <Music size={14} />
                  )}
                  <span className="truncate max-w-[130px] text-[13px] font-semibold tracking-wide">
                    {selectedAudio ? selectedAudio.title : "Thêm âm thanh"}
                  </span>
                </div>

                {selectedAudio && (
                  <div className="pr-2 pl-1 py-1 flex items-center border-l border-white/20">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAudio(null);
                      }}
                      className="p-1 rounded-full hover:bg-white/20 text-white/70 hover:text-white transition-colors"
                      title="Xóa âm thanh"
                    >
                      <X size={14} strokeWidth={2.5} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {previewUrl ? (
              isVideo ? (
                <video src={previewUrl} className="max-w-full max-h-full object-contain" controls autoPlay loop muted />
              ) : (
                <img src={previewUrl} alt="Preview" className="max-w-full max-h-full object-contain" />
              )
            ) : (
              <Loader2 className="text-[#FF9EAA] animate-spin" size={40} />
            )}
          </div>

          <button onClick={onClose} className="absolute top-6 left-6 flex items-center gap-2 text-gray-500 hover:text-[#FF9EAA] text-sm font-bold transition-colors bg-white/80 px-3 py-1.5 rounded-full shadow-sm backdrop-blur-sm">
            <ChevronLeft size={18} /> Chọn lại
          </button>
        </div>

        {/* === RIGHT: EDITOR AREA === */}
        <div className="w-full md:w-[380px] bg-white flex flex-col h-full border-l border-pink-50 overflow-y-auto custom-scrollbar relative">

          <div className="p-5 border-b border-pink-50 flex items-center gap-3 flex-shrink-0">
            <div className="w-11 h-11 rounded-full p-[2px] bg-gradient-to-tr from-[#FF9EAA] to-pink-100">
              <div className="w-full h-full rounded-full border-2 border-white overflow-hidden">
                <img src={displayInfo.avatar} alt="User" className="w-full h-full object-cover" />
              </div>
            </div>
            <div>
              <h4 className="font-bold text-sm text-gray-900">{displayInfo.name}</h4>
              <p className="text-xs text-[#FF9EAA] font-medium">Đang tạo khoảnh khắc mới ✨</p>
            </div>
          </div>

          <div className="flex-1 p-5 flex flex-col min-h-0">
            <textarea
              className="w-full flex-1 min-h-[120px] text-[15px] text-gray-700 placeholder-gray-400 outline-none resize-none leading-relaxed bg-transparent"
              placeholder="Viết chú thích ngọt ngào cho khoảnh khắc này..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              disabled={isUploading}
              autoFocus
            />

            <div className="flex items-center gap-3 mt-2 pt-3 border-t border-dashed border-pink-100 flex-shrink-0">
              <button className="p-2 rounded-full hover:bg-pink-50 text-gray-400 hover:text-[#FF9EAA] transition-colors"><Smile size={20} /></button>
              <button className="p-2 rounded-full hover:bg-pink-50 text-gray-400 hover:text-[#FF9EAA] transition-colors"><Hash size={20} /></button>
              <button className="p-2 rounded-full hover:bg-pink-50 text-gray-400 hover:text-[#FF9EAA] transition-colors"><AtSign size={20} /></button>
              <div className="flex-1"></div>
              <span className="text-xs text-gray-300 font-medium">{caption.length}/2200</span>
            </div>

            {/* Thay thế đoạn input cũ bằng đoạn này */}
            <LocationPicker
              value={location}
              onChange={(val) => setLocation(val)}
              placeholder="Thêm địa điểm vào khoảnh khắc..."
            />
          </div>

          <div className="p-5 border-t border-pink-50 flex-shrink-0 bg-white sticky bottom-0 z-10">
            <div className="flex items-center justify-between mb-4 relative group/privacy">
              <span className="text-sm font-medium text-gray-500">Ai có thể xem?</span>

              <div className="relative">
                {/* BUTTON PILL */}
                <button
                  type="button"
                  onClick={() => setIsPrivacyOpen(v => !v)}
                  disabled={isUploading}
                  className="
      flex items-center gap-2
      px-4 py-2.5
      rounded-full
      bg-gradient-to-r from-pink-50 to-pink-100
      border border-pink-200
      text-pink-600 text-sm font-semibold
      shadow-sm hover:shadow-md
      transition-all duration-200
      disabled:opacity-60 disabled:cursor-not-allowed
    "
                >
                  {privacyOptions.find(o => o.value === privacy)?.icon}
                  {privacyOptions.find(o => o.value === privacy)?.label}
                  <ChevronDown size={14} className={`ml-1 transition-transform ${isPrivacyOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* DROPDOWN MENU */}
                {isPrivacyOpen && (
                  <div
                    className="
        absolute bottom-full right-0 mb-2
        min-w-[180px]
        bg-white
        rounded-2xl
        shadow-xl
        border border-pink-100
        overflow-hidden
        z-50
      "
                  >
                    {privacyOptions.map(option => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setPrivacy(option.value);
                          setIsPrivacyOpen(false);
                        }}
                        className="
            w-full
            flex items-center gap-3
            px-4 py-3
            text-sm font-medium
            text-gray-700
            hover:bg-pink-50 hover:text-pink-500
            transition
          "
                      >
                        <span className="text-pink-400">{option.icon}</span>
                        <span className="flex-1 text-left">{option.label}</span>

                        {/* check nhẹ cho option đang chọn */}
                        {privacy === option.value && (
                          <span className="text-pink-400 text-xs font-bold">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={onClose}
                disabled={isUploading}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm text-gray-500 bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                Hủy bỏ
              </button>

              <button
                onClick={handlePost}
                disabled={isUploading}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-[#FF9EAA] to-[#ff8fab] hover:shadow-lg hover:shadow-pink-200 transition-all flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Đang đăng...
                  </>
                ) : (
                  "Chia sẻ ngay"
                )}
              </button>
            </div>
          </div>

          <MusicPickerModal
            isOpen={showMusicPicker}
            onClose={() => setShowMusicPicker(false)}
            onSelect={(audio) => {
              setSelectedAudio(audio);
            }}
          />

        </div>
      </div>
    </div>
  );
};

export default CreatePostModal;