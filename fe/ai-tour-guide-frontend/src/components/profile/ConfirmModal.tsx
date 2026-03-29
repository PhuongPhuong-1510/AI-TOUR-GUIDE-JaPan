// src/components/profile/ConfirmModal.tsx
import React, { useEffect } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  isLoading?: boolean;
  disableBackdrop?: boolean;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  isLoading,
  disableBackdrop = false,
}) => {
   useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isLoading, onClose]);

  // ✅ Return condition đặt sau hook
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[10001] flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
    >
      {/* Backdrop */}
      <button
        aria-label="Close"
        className={`absolute inset-0 transition-opacity duration-200 ${
          disableBackdrop ? "bg-transparent" : "bg-black/55 backdrop-blur-[6px]"
        }`}
        onClick={!isLoading ? onClose : undefined}
      />

      {/* Panel */}
      <div
        className={[
          "relative z-10 w-full max-w-[420px]",
          // Mobile bottom-sheet vibe + desktop centered card
          "rounded-3xl sm:rounded-2xl",
          "bg-white shadow-[0_20px_70px_-20px_rgba(0,0,0,0.45)]",
          "border border-black/5",
          "overflow-hidden",
          // animation: subtle, native
          "animate-[cm_in_160ms_ease-out]",
        ].join(" ")}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 pt-5">
          <div className="flex items-center gap-3">
            
            <div className="min-w-0">
              <h3
                id="confirm-modal-title"
                className="text-[16px] font-semibold text-gray-900 leading-tight truncate"
              >
                {title}
              </h3>
              <p
                id="confirm-modal-desc"
                className="text-[13px] text-gray-500 leading-snug mt-0.5 line-clamp-2"
              >
                {message}
              </p>
            </div>
          </div>

          {!isLoading && (
            <button
              onClick={onClose}
              className="h-9 w-9 rounded-full grid place-items-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 active:scale-95 transition"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Divider */}
        <div className="mt-4 h-px bg-gray-100" />

        {/* Actions */}
        <div className="px-5 py-4">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={isLoading}
              className={[
                "flex-1 h-11 rounded-xl",
                "bg-gray-100 hover:bg-gray-200 text-gray-800",
                "text-[14px] font-semibold",
                "transition active:scale-[0.98] disabled:opacity-60",
                "focus:outline-none focus:ring-2 focus:ring-black/10 focus:ring-offset-2",
              ].join(" ")}
            >
              Hủy
            </button>

            <button
              onClick={onConfirm}
              disabled={isLoading}
              className={[
                "flex-1 h-11 rounded-xl",
                // TikTok-like solid button but not quá “template”
                "bg-[#FE2C55] hover:bg-[#E02648] text-white",
                "text-[14px] font-semibold",
                "shadow-[0_10px_22px_-12px_rgba(254,44,85,0.55)]",
                "transition active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed",
                "focus:outline-none focus:ring-2 focus:ring-[#FE2C55]/30 focus:ring-offset-2",
                "inline-flex items-center justify-center gap-2",
              ].join(" ")}
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Đang xử lý…</span>
                </>
              ) : (
                "Xóa"
              )}
            </button>
          </div>

          {/* small safe-area padding for mobile */}
          <div className="h-1" />
        </div>

        {/* Keyframes (Tailwind arbitrary animation) */}
        <style>{`
          @keyframes cm_in {
            from { transform: translateY(10px) scale(.98); opacity: 0; }
            to   { transform: translateY(0) scale(1); opacity: 1; }
          }
        `}</style>
      </div>
    </div>
  );
};

export default ConfirmModal;