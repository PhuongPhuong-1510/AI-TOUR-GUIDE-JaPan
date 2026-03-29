// components/LivePreview.tsx
import React, { useState } from "react";
import { 
  useLocalCameraTrack, 
  useLocalMicrophoneTrack, 
  LocalVideoTrack, 
} from "agora-rtc-react";
import { generateRoomId, createLiveRoomInDatabase } from "../../services/liveService";
import { useNavigate } from "react-router-dom";
import { Camera, Mic, MicOff, Video, VideoOff, Settings } from "lucide-react";

const APP_ID = "YOUR_AGORA_APP_ID"; // Lấy từ trang quản trị Agora

const LivePreview = () => {
  const navigate = useNavigate();
  
  // State quản lý tiêu đề và trạng thái loading
  const [title, setTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // --- AGORA HOOKS (Tự động xin quyền Camera/Mic) ---
  // localCameraTrack: Luồng video từ camera
  // localMicrophoneTrack: Luồng âm thanh từ mic
  const { localCameraTrack, error: camError } = useLocalCameraTrack(true);
  const { localMicrophoneTrack, error: micError } = useLocalMicrophoneTrack(true);

  // Logic Bật/Tắt Mic & Cam lúc Preview
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  const toggleMic = () => {
    if (localMicrophoneTrack) {
      localMicrophoneTrack.setEnabled(!micOn);
      setMicOn(!micOn);
    }
  };

  const toggleCam = () => {
    if (localCameraTrack) {
      localCameraTrack.setEnabled(!camOn);
      setCamOn(!camOn);
    }
  };

  // --- LOGIC CHÍNH: BẮT ĐẦU LIVE ---
  const handleStartLive = async () => {
    if (!title.trim()) {
      alert("Vui lòng nhập tiêu đề buổi Live!");
      return;
    }

    setIsCreating(true);

    try {
      // 1. Tạo Room ID (Ví dụ user đang login có id là 'user_99')
      const roomId = generateRoomId("user_99");

      // 2. Lưu trạng thái "LIVE" lên Database
      await createLiveRoomInDatabase(roomId, title, "user_99");

      // 3. Điều hướng sang trang Live Stream chính thức
      // Truyền theo roomId và trạng thái media
      navigate(`/live/${roomId}`, { 
        state: { isHost: true, micOn, camOn } 
      });

    } catch (error) {
      console.error("Lỗi tạo phòng:", error);
      alert("Không thể bắt đầu Live. Vui lòng thử lại.");
    } finally {
      setIsCreating(false);
    }
  };

  // --- GIAO DIỆN (UI) ---
  return (
    <div className="relative w-full h-screen bg-gray-900 text-white flex flex-col items-center justify-center overflow-hidden">
      
      {/* 1. LAYER VIDEO PREVIEW (Nền) */}
      <div className="absolute inset-0 z-0">
        {camOn && localCameraTrack ? (
          <LocalVideoTrack 
            track={localCameraTrack} 
            play={true} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gray-800 flex items-center justify-center">
            <p className="text-gray-500">Camera đang tắt</p>
          </div>
        )}
      </div>

      {/* Lớp phủ tối để text nổi hơn */}
      <div className="absolute inset-0 bg-black/40 z-10" />

      {/* 2. LAYER CONTROLS (Nổi lên trên) */}
      <div className="relative z-20 w-full max-w-md px-6 flex flex-col gap-8 items-center">
        
        {/* Tiêu đề & Nút đóng */}
        <div className="w-full flex justify-between items-start">
           <button onClick={() => navigate(-1)} className="text-white/80 hover:text-white">Hủy</button>
        </div>

        {/* Nhập Tiêu đề Live */}
        <div className="w-full bg-black/30 backdrop-blur-md p-4 rounded-2xl border border-white/20">
            <label className="text-xs text-gray-300 uppercase font-bold mb-2 block">Tiêu đề Live</label>
            <input 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Hôm nay bạn muốn nói gì?..."
              className="w-full bg-transparent text-xl font-bold placeholder:text-white/40 outline-none"
              autoFocus
            />
        </div>

        {/* Các nút chỉnh thiết bị (Mic/Cam/Làm đẹp) */}
        <div className="flex gap-6">
            <button onClick={toggleCam} className="flex flex-col items-center gap-2 group">
                <div className={`p-4 rounded-full transition-all ${camOn ? 'bg-white/20' : 'bg-red-500/80'}`}>
                    {camOn ? <Video size={24} /> : <VideoOff size={24} />}
                </div>
                <span className="text-xs font-medium">Camera</span>
            </button>

            <button onClick={toggleMic} className="flex flex-col items-center gap-2 group">
                <div className={`p-4 rounded-full transition-all ${micOn ? 'bg-white/20' : 'bg-red-500/80'}`}>
                   {micOn ? <Mic size={24} /> : <MicOff size={24} />}
                </div>
                <span className="text-xs font-medium">Micro</span>
            </button>

            <button className="flex flex-col items-center gap-2 group">
                <div className="p-4 rounded-full bg-white/20">
                   <Settings size={24} />
                </div>
                <span className="text-xs font-medium">Làm đẹp</span>
            </button>
        </div>

        {/* Nút BẮT ĐẦU LIVE */}
        <button 
          onClick={handleStartLive}
          disabled={isCreating}
          className="w-full py-4 bg-[#F06292] hover:bg-[#E91E63] rounded-full text-white font-bold text-lg shadow-lg shadow-pink-500/40 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isCreating ? "Đang khởi tạo..." : "BẮT ĐẦU LIVE 🚀"}
        </button>

        <p className="text-xs text-white/50 text-center px-4">
           Bằng việc phát trực tiếp, bạn đồng ý với Quy tắc cộng đồng của chúng tôi.
        </p>

      </div>
    </div>
  );
};

export default LivePreview;