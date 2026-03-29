import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Camera, Trash2, Plus, Save, Loader2 } from 'lucide-react';

// Types
type HighlightItem = {
  id: string;
  src: string; // url or blob url
  type?: string; // 'image' | 'video' | ...
  file?: File; // optional transient file for newly added media
};

interface EditHighlightModalProps {
  isOpen: boolean;
  onClose: () => void;
  highlight?: {
    id: string;
    title?: string;
    cover?: string;
    items?: HighlightItem[];
  } | null;
  onUpdate: (
    id: string,
    newTitle: string,
    coverFile: File | undefined,
    finalStories: HighlightItem[]
  ) => Promise<boolean>;
  onDeleteHighlight: (id: string) => Promise<boolean>;
}

const noop = () => {};

const EditHighlightModal: React.FC<EditHighlightModalProps> = ({
  isOpen,
  onClose = noop,
  highlight = null,
  onUpdate,
  onDeleteHighlight,
}) => {
  // Local state
  const [title, setTitle] = useState<string>('');
  const [coverPreview, setCoverPreview] = useState<string>('');
  const [coverFile, setCoverFile] = useState<File | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [localStories, setLocalStories] = useState<HighlightItem[]>([]);

  // Refs
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const addStoryInputRef = useRef<HTMLInputElement | null>(null);
  const createdBlobUrls = useRef<string[]>([]);

  // ---------------- Reset modal state when highlight changes ----------------
  useEffect(() => {
    if (isOpen) {
      setTitle(highlight?.title || '');
      setCoverPreview(highlight?.cover || '');
      setCoverFile(undefined);
      // Deep copy items, filter undefined just in case
      setLocalStories((highlight?.items || []).filter(Boolean).map(i => ({ ...i })));
    }
  }, [isOpen, highlight]);

  // ---------------- Cleanup blob URLs ----------------
  useEffect(() => {
    return () => {
      createdBlobUrls.current.forEach(url => {
        try { URL.revokeObjectURL(url); } catch (e) {}
      });
      createdBlobUrls.current = [];
    };
  }, []);

  // ---------------- Lock body scroll ----------------
  useEffect(() => {
    if (isOpen) {
      const orig = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = orig; };
    }
  }, [isOpen]);

  // ---------------- Escape key to close ----------------
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // ---------------- Helpers ----------------
  const createBlobUrl = (file: File) => {
    const url = URL.createObjectURL(file);
    createdBlobUrls.current.push(url);
    return url;
  };

  // ---------------- Cover Change ----------------
  const handleCoverChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Revoke previous previews
    createdBlobUrls.current.forEach(u => { try { URL.revokeObjectURL(u); } catch {} });
    createdBlobUrls.current = [];

    const url = createBlobUrl(file);
    setCoverFile(file);
    setCoverPreview(url);

    try { e.currentTarget.value = ''; } catch {}
  }, []);

  // ---------------- Add Story Local ----------------
  const handleAddStoryLocal = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = createBlobUrl(file);
    const newItem: HighlightItem = {
      id: crypto.randomUUID(),
      src: url,
      type: file.type.startsWith('video/') ? 'video' : 'image',
      file,
    };

    setLocalStories(prev => [...prev, newItem]);
    try { e.currentTarget.value = ''; } catch {}
  }, []);

  // ---------------- Remove Local Story ----------------
  const handleRemoveStoryLocal = useCallback((storyId: string) => {
    if (!window.confirm('Xóa ảnh này khỏi danh sách tạm?')) return;

    setLocalStories(prev => {
      const toRemove = prev.find(p => p.id === storyId);
      if (toRemove && toRemove.src && createdBlobUrls.current.includes(toRemove.src)) {
        try { URL.revokeObjectURL(toRemove.src); } catch {}
        createdBlobUrls.current = createdBlobUrls.current.filter(u => u !== toRemove.src);
      }
      return prev.filter(item => item.id !== storyId);
    });
  }, []);

  // ---------------- Save / Commit ----------------
  const handleSave = useCallback(async () => {
    if (!highlight?.id || isSaving) return;

    setIsSaving(true);
    try {
      const finalStories = localStories.filter(Boolean).map(item => ({ ...item }));
      const ok = await onUpdate(highlight.id, title.trim(), coverFile, finalStories);
      if (ok) onClose();
    } catch (err) {
      console.error('Lỗi khi lưu highlight:', err);
    } finally {
      setIsSaving(false);
    }
  }, [highlight?.id, isSaving, localStories, onUpdate, title, coverFile, onClose]);

  // ---------------- Delete Highlight ----------------
  const handleDelete = useCallback(async () => {
    if (!highlight?.id) return;
    if (!window.confirm('Bạn có chắc chắn muốn xóa bộ sưu tập này không?')) return;

    setIsSaving(true);
    try {
      const ok = await onDeleteHighlight(highlight.id);
      if (ok) onClose();
    } catch (err) {
      console.error('Lỗi khi xóa highlight:', err);
    } finally {
      setIsSaving(false);
    }
  }, [highlight?.id, onDeleteHighlight, onClose]);

  // ---------------- Guard render ----------------
  if (!isOpen || !highlight) return null;

  const onOverlayClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      aria-modal
      role="dialog"
      aria-label="Chỉnh sửa Highlight"
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={onOverlayClick}
    >
      <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] z-10">
        {/* HEADER */}
        <div className="p-6 bg-gray-50 border-b border-gray-100 text-center relative">
          <button onClick={onClose} aria-label="Đóng" className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={20} /></button>
          <h3 className="font-bold text-lg text-gray-800 mb-4">Chỉnh sửa bộ sưu tập</h3>

          <div className="relative w-24 h-24 mx-auto mb-4 group cursor-pointer" onClick={() => coverInputRef.current?.click()}>
            <div className="w-full h-full rounded-full border-[3px] border-white shadow-md overflow-hidden bg-gray-100">
              {coverPreview ? <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" /> : (
                <div className="w-full h-full flex items-center justify-center text-gray-300"><Camera size={28} /></div>
              )}
            </div>
            <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="text-white" size={24} />
            </div>
            <input type="file" ref={coverInputRef} hidden accept="image/*" onChange={handleCoverChange} />
          </div>

          <input
            type="text"
            className="text-center font-bold text-lg bg-transparent border-b border-gray-300 focus:border-[#FF9EAA] outline-none pb-1 w-2/3 mx-auto placeholder-gray-400"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên Highlight"
            aria-label="Tên highlight"
            maxLength={60}
          />
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 bg-white custom-scrollbar">
          <div className="flex items-center justify-between mb-3 px-2">
            <span className="text-xs font-bold text-gray-400 uppercase">Nội dung ({localStories?.length || 0})</span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => addStoryInputRef.current?.click()} className="text-xs font-bold text-[#FF9EAA] hover:text-pink-600 flex items-center gap-1">
                <Plus size={14} /> Thêm ảnh/video
              </button>
              <input type="file" ref={addStoryInputRef} hidden accept="image/*,video/*" onChange={handleAddStoryLocal} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {localStories.filter(Boolean).map(item => (
              <div key={item.id} className="aspect-[3/4] relative group rounded-lg overflow-hidden bg-gray-100">
                {item.type?.startsWith('video') ? (
                  <video src={item.src} className="w-full h-full object-cover" muted playsInline />
                ) : (
                  <img src={item.src} className="w-full h-full object-cover" alt="story" />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    onClick={() => handleRemoveStoryLocal(item.id)}
                    className="p-2 bg-white/20 hover:bg-red-500 rounded-full text-white transition-colors"
                    aria-label="Xóa ảnh tạm"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}

            {/* add tile */}
            <div onClick={() => addStoryInputRef.current?.click()} className="aspect-[3/4] rounded-lg border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:border-[#FF9EAA] hover:bg-pink-50 transition-colors">
              <Plus size={24} className="text-gray-300" />
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3 flex-shrink-0">
          <button onClick={handleDelete} disabled={isSaving} className="px-4 py-3 rounded-xl text-red-500 font-bold text-sm hover:bg-red-50 transition-colors flex items-center gap-2">
            <Trash2 size={18} /> Xóa BST
          </button>

          <button onClick={handleSave} disabled={isSaving} className="flex-1 py-3 rounded-xl bg-[#FF9EAA] hover:bg-[#ff8fab] text-white font-bold text-sm shadow-lg shadow-pink-200 transition-all flex items-center justify-center gap-2">
            {isSaving ? <Loader2 className="animate-spin" /> : <Save size={18} />} Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditHighlightModal;
