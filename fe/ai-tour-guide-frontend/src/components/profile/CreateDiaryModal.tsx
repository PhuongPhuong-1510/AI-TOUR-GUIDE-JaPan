import React, { useState, useRef, useEffect } from 'react';
import { X, Image, Smile, Loader2, MapPin, Plus,ChevronDown,Globe,Users,Lock } from 'lucide-react';
import EmojiPicker, { EmojiClickData } from 'emoji-picker-react';
import { createPortal } from "react-dom";
import ConfirmModal from './ConfirmModal';
import LocationPicker from './LocationPicker';
interface CreateDiaryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (caption: string, files: File[], location: string, privacy: 'public' | 'friends' | 'private') => Promise<void>;
}

const CreateDiaryModal: React.FC<CreateDiaryModalProps> = ({
    isOpen,
    onClose,
    onSubmit
}) => {
    const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>('public');

    const [caption, setCaption] = useState('');
    const [mediaFiles, setMediaFiles] = useState<File[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);

    const [isLoading, setIsLoading] = useState(false);

    const inputRef = useRef<HTMLInputElement>(null);
    const emojiButtonRef = useRef<HTMLButtonElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [location, setLocation] = useState('');

    const [isOpen1, setIsOpen] = useState(false);

const options = [
  { value: 'public', label: 'Mọi người', icon: <Globe size={14} /> },
  { value: 'friends', label: 'Bạn bè', icon: <Users size={14} /> },
  { value: 'private', label: 'Chỉ mình tôi', icon: <Lock size={14} /> },
];
    useEffect(() => {
        return () => {
            previewUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [previewUrls]);


    if (!isOpen) return null;

    const clearAllMedia = () => {
        previewUrls.forEach(url => URL.revokeObjectURL(url));
        setMediaFiles([]);
        setPreviewUrls([]);
    };

    const removeMedia = (index: number) => {
        // Xóa file tại vị trí index
        const urlToRemove = previewUrls[index];
        URL.revokeObjectURL(urlToRemove);

        setMediaFiles(prev => prev.filter((_, i) => i !== index));
        setPreviewUrls(prev => prev.filter((_, i) => i !== index));
    };

    const onEmojiClick = (emojiData: EmojiClickData) => {
        const textarea = textareaRef.current;
        if (!textarea) {
            setCaption(prev => prev + emojiData.emoji);
            setIsEmojiPickerOpen(false);
            return;
        }
        const { selectionStart, selectionEnd } = textarea;
        const emoji = emojiData.emoji;
        const newText = caption.substring(0, selectionStart) + emoji + caption.substring(selectionEnd);
        setCaption(newText);
        setIsEmojiPickerOpen(false);
        setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = selectionStart + emoji.length;
            textarea.focus();
        }, 0);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const newFiles = Array.from(e.target.files);
            const newUrls = newFiles.map(file => URL.createObjectURL(file));
            setMediaFiles(prev => [...prev, ...newFiles]);
            setPreviewUrls(prev => [...prev, ...newUrls]);
        }
        if (inputRef.current) inputRef.current.value = '';
    };

    const handleCloseAttempt = () => {
        if (caption.trim() || mediaFiles.length > 0) {
            setIsConfirmOpen(true);
        } else {
            clearAllMedia();
            onClose();
        }
    };

    const handleDiscard = () => {
        setIsConfirmOpen(false);
        setCaption('');
        clearAllMedia();
        onClose();
    };

    const handleCancelDiscard = () => {
        setIsConfirmOpen(false);
    };

    const handleSubmit = async () => {
        console.log("🚀 [TRẠM 1 - MODAL] Giá trị privacy lấy từ giao diện:", privacy); // <--- THÊM DÒNG NÀY
        // 👇 SỬA LOGIC CHECK: Chỉ chặn khi CẢ caption và ảnh đều trống
        if (!caption.trim() && mediaFiles.length === 0) {
            return alert('Bạn hãy viết nội dung hoặc chọn ảnh nhé!');
        }

        setIsLoading(true);
        try {
        // 🌟 Gửi thêm biến privacy xuống hàm xử lý
        await onSubmit(caption, mediaFiles, location, privacy);
        setCaption('');
        setPrivacy('public'); // Reset về mặc định
        clearAllMedia();
        onClose();
    } catch (err) {
        console.error(err);
        alert('Lỗi khi đăng nhật ký');
    } finally {
        setIsLoading(false);
    }
    };
    // --- LOGIC TÍNH TOÁN CLASS CHO GRID FACEBOOK STYLE ---
    const getGridClass = (total: number, index: number) => {
        // Mặc định là khung vuông
        let className = "relative group rounded-lg overflow-hidden border border-gray-200 h-40";

        // Logic hiển thị đặc biệt
        if (total === 1) {
            className += " col-span-2 h-[350px]"; // 1 ảnh full
        } else if (total === 3 && index === 0) {
            className += " col-span-2 h-[200px]"; // Ảnh đầu to nếu tổng là 3
        }

        return className;
    };

    return (
<div className="fixed inset-0 z-[9999] flex items-start justify-center bg-black/50 overflow-y-auto pt-20">            <div className="w-full max-w-2xl mx-4 bg-white border border-gray-200 shadow-2xl rounded-xl overflow-hidden animate-scaleIn flex flex-col max-h-[90vh]">

                {/* HEADER */}
                <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-white sticky top-0 z-10">
                    <h2 className="text-lg font-bold text-gray-900">Tạo bài viết mới</h2>
                    <button onClick={handleCloseAttempt} className="p-2 rounded-full hover:bg-gray-100 transition text-gray-500">
                        <X size={24} />
                    </button>
                </div>

                {/* BODY */}
                <div className="flex-1 overflow-y-auto p-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 h-full min-h-[400px]">

                        {/* CỘT TRÁI: PREVIEW ẢNH (Dạng Grid Facebook) */}
                        <div className="bg-gray-50 p-4 border-b md:border-b-0 md:border-r border-gray-200 flex flex-col">
                            {mediaFiles.length === 0 ? (
                                <div
                                    onClick={() => inputRef.current?.click()}
                                    className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl hover:bg-gray-100 cursor-pointer transition text-gray-400 min-h-[300px]"
                                >
                                    <Image size={48} className="mb-2 opacity-50" />
                                    <span className="font-medium">Thêm ảnh/video</span>
                                    <span className="text-xs mt-1">Kéo thả hoặc click để chọn</span>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    {/* 👇 LOGIC HIỂN THỊ TỐI ĐA 4 ẢNH */}
                                    {previewUrls.map((url, index) => {
                                        // Chỉ render 4 ảnh đầu tiên
                                        if (index > 3) return null;

                                        const remainingCount = previewUrls.length - 4;
                                        const isOverlay = index === 3 && remainingCount > 0;

                                        return (
                                            <div key={index} className={getGridClass(previewUrls.length, index)}>
                                                <img src={url} alt={`preview ${index}`} className="w-full h-full object-cover" />

                                                {/* Nút xóa ảnh (Chỉ hiện khi hover và không có overlay che) */}
                                                {!isOverlay && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); removeMedia(index); }}
                                                        className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all transform scale-90 group-hover:scale-100 z-20"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                )}

                                                {/* Overlay +Số lượng (Tại ảnh thứ 4) */}
                                                {isOverlay && (
                                                    <div
                                                        className="absolute inset-0 bg-black/60 flex items-center justify-center cursor-pointer"
                                                        onClick={() => {
                                                            // Logic: Khi click vào +3, có thể mở modal xem full hoặc đơn giản là mở lại input chọn thêm
                                                            inputRef.current?.click();
                                                        }}
                                                    >
                                                        <span className="text-white text-3xl font-bold">+{remainingCount}</span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* Nút thêm ảnh nhỏ (nếu chưa quá nhiều và chưa bị che bởi overlay) */}
                                    {mediaFiles.length < 4 && (
                                        <div
                                            onClick={() => inputRef.current?.click()}
                                            className="flex items-center justify-center bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg h-40 cursor-pointer hover:bg-gray-200 transition text-gray-400"
                                        >
                                            <Plus size={32} />
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Nút thêm ảnh dự phòng bên dưới nếu danh sách đã đầy grid */}
                            {mediaFiles.length >= 4 && (
                                <button
                                    onClick={() => inputRef.current?.click()}
                                    className="mt-4 flex items-center justify-center gap-2 w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition text-sm font-medium"
                                >
                                    <Plus size={16} /> Thêm ảnh khác
                                </button>
                            )}
                        </div>

                        {/* CỘT PHẢI: NHẬP LIỆU (Giữ nguyên) */}
                        <div className="p-4 flex flex-col">
                            <div className="flex-1">
                                <textarea
                                    ref={textareaRef}
                                    value={caption}
                                    onChange={(e) => setCaption(e.target.value)}
                                    placeholder="Viết chú thích..."
                                    className="w-full h-full min-h-[200px] p-2 bg-transparent text-gray-900 placeholder-gray-400 border-none focus:ring-0 focus:outline-none resize-none font-emoji text-[15px] leading-relaxed"
                                />
                            </div>

                            <div className="flex justify-between items-center py-3 border-t border-gray-100 mt-4 relative">
                                <div className="flex gap-4 text-gray-500">
                                    <button
                                        ref={emojiButtonRef}
                                        onClick={() => setIsEmojiPickerOpen(!isEmojiPickerOpen)}
                                        className="hover:text-gray-900 transition relative"
                                    >
                                        <Smile size={22} />
                                    </button>
                                    <LocationPicker
                                        value={location}
                                        onChange={(val) => setLocation(val)}
                                    />
                                </div>
                                <div className="text-xs text-gray-400">
                                    {caption.length}/2200
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {isEmojiPickerOpen && emojiButtonRef.current && createPortal(
                    <div
                        style={{
                            position: "absolute",
                            top: emojiButtonRef.current.getBoundingClientRect().bottom + window.scrollY + 8,
                            left: emojiButtonRef.current.getBoundingClientRect().left + window.scrollX,
                            zIndex: 10000,
                        }}
                    >
                        <EmojiPicker onEmojiClick={onEmojiClick} autoFocusSearch={false} height={350} previewConfig={{ showPreview: false }} />
                    </div>,
                    document.body
                )}

                <input type="file" ref={inputRef} hidden multiple accept="image/*,video/*" onChange={handleFileChange} />

                {/* Tìm đến phần Footer - thẻ div chứa nút handleSubmit */}
<div className="p-4 border-t border-gray-100 flex justify-between items-center bg-white">
    
   <div className="relative">
  {/* BUTTON */}
  <button
    type="button"
    onClick={() => setIsOpen(!isOpen1)}
    className="
      flex items-center gap-2
      px-4 py-2.5
      rounded-full
      bg-gradient-to-r from-pink-50 to-pink-100
      border border-pink-200
      text-pink-600 text-sm font-semibold
      shadow-sm
      hover:shadow-md
      transition-all duration-200
    "
  >
    {options.find(o => o.value === privacy)?.icon}
    {options.find(o => o.value === privacy)?.label}
    <ChevronDown size={14} className="ml-1" />
  </button>

  {/* DROPDOWN MENU */}
  {isOpen1 && (
    <div className="
      absolute bottom-full mb-2
      w-full
      bg-white
      rounded-2xl
      shadow-xl
      border border-pink-100
      overflow-hidden
      animate-fadeIn
      z-50
    ">
      {options.map(option => (
        <div
          key={option.value}
          onClick={() => {
            setPrivacy(option.value as any);
            setIsOpen(false);
          }}
          className="
            flex items-center gap-3
            px-4 py-3
            text-sm font-medium
            text-gray-700
            hover:bg-pink-50
            hover:text-pink-500
            cursor-pointer
            transition
          "
        >
          <span className="text-pink-400">{option.icon}</span>
          {option.label}
        </div>
      ))}
    </div>
  )}
</div>

    <button
        onClick={handleSubmit}
        disabled={isLoading || (!caption.trim() && mediaFiles.length === 0)}
        className="bg-[#FE2C55] hover:bg-[#E0274B] text-white px-8 py-2.5 rounded-md font-semibold text-sm flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
    >
        {isLoading && <Loader2 size={16} className="animate-spin" />}
        {isLoading ? 'Đang đăng...' : 'Đăng'}
    </button>
</div>

                <ConfirmModal
                    isOpen={isConfirmOpen}
                    onClose={handleCancelDiscard}
                    onConfirm={handleDiscard}
                    title="Bỏ bài viết?"
                    message="Nếu rời đi bây giờ, bạn sẽ mất những gì vừa chỉnh sửa."
                    isLoading={false}
                />
            </div>
        </div>
    );
};

export default CreateDiaryModal;