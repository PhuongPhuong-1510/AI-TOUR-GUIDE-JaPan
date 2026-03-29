import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { GeoapifyFeature, autocompleteGeoapify } from "../services/geocodeService";

// --- Icons ---
interface SearchIconProps {
  className: string;
}

const SearchIcon = ({ className }: SearchIconProps) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    />
  </svg>
);

// --- Props ---
interface AutocompleteInputProps {
  value: string;
  onChange: (val: string) => void;
  onSelect: (feature: GeoapifyFeature) => void;
  isUserTyping: boolean;
  placeholder?: string;
  disabled?: boolean;
  locked?: boolean;
  className?: string;
  showSearchButton?: boolean;
  enableSuggestions?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
  value,
  onChange,
  onSelect,
  isUserTyping,
  placeholder,
  disabled,
  locked,
  showSearchButton,
  enableSuggestions = true,
  onKeyDown,
}) => {
  const [suggestions, setSuggestions] = useState<GeoapifyFeature[]>([]);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  // 🔑 REF CHỐT HẠ LỖI GỌI API LẠI
  const isSelectingRef = useRef(false);

  // --- State tọa độ cho Portal ---
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 0,
  });

  // --- Logic 1: ✅ Event-based Position Update (FIXED) ---
  useEffect(() => {
    if (suggestions.length === 0) return;

    const updatePosition = () => {
      if (inputRef.current) {
        const rect = inputRef.current.getBoundingClientRect();
        const newTop = rect.bottom + window.scrollY;
        const newLeft = rect.left + window.scrollX;
        const newWidth = rect.width;

        setCoords((prev) => {
          // ✅ Chỉ update nếu thay đổi > 1px
          if (
            Math.abs(prev.top - newTop) < 1 &&
            Math.abs(prev.left - newLeft) < 1 &&
            Math.abs(prev.width - newWidth) < 1
          ) {
            return prev;
          }
          return { top: newTop, left: newLeft, width: newWidth };
        });
      }
    };

    // ✅ Update ngay lần đầu khi suggestions xuất hiện
    updatePosition();

    // ✅ Update khi có scroll/resize (event-based, không loop)
    const handleUpdate = () => {
      requestAnimationFrame(updatePosition);
    };

    window.addEventListener("scroll", handleUpdate, { passive: true });
    window.addEventListener("resize", handleUpdate);

    return () => {
      window.removeEventListener("scroll", handleUpdate);
      window.removeEventListener("resize", handleUpdate);
    };
  }, [suggestions]); // ✅ Depend vào suggestions object, không chỉ length

  // --- Logic 2: Gọi API (ĐÃ FIX ĐÚNG GỐC) ---
  useEffect(() => {
    // 🔒 CHẶN GỌI API SAU KHI CLICK SUGGESTION
    if (isSelectingRef.current) {
      isSelectingRef.current = false;
      return;
    }

    if (!isUserTyping) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    if (!enableSuggestions || !value || locked) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    setLoading(true);

    if (controllerRef.current) controllerRef.current.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const { signal } = controller;

    debounceRef.current = setTimeout(async () => {
      try {
        const results = await autocompleteGeoapify(value, signal);
        if (!signal.aborted) {
          setSuggestions(results);
        }
      } catch (e: any) {
        if (e.name !== "AbortError") console.error(e);
        if (!signal.aborted) setSuggestions([]);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      controller.abort();
    };
  }, [value, isUserTyping, locked, enableSuggestions]);

  // --- Handlers ---

  const handleSelect = (feature: GeoapifyFeature) => {

    // 🔑 ĐÁNH DẤU ĐANG SELECT (FIX GỐC)
    isSelectingRef.current = true;

    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }

    setLoading(false);
    setSuggestions([]);

    onSelect(feature);
  };

  const handleInputChange = (val: string) => {
    onChange(val);
  };

  return (
    <div className="relative w-full max-w-xl mx-auto">
      <div className="relative flex items-center w-full bg-white rounded-full shadow-xl transition-all duration-300 focus-within:ring-2 focus-within:ring-pink-300/40">
        <div className="absolute left-4 text-gray-400">
          <SearchIcon className="w-5 h-5" />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder || "Tìm kiếm địa điểm"}
          disabled={disabled}
          className="w-full py-3 pl-12 pr-16 text-black bg-transparent placeholder-gray-500 rounded-full focus:outline-none"
        />

        {showSearchButton && (
          <button
            className="absolute right-1 flex items-center justify-center h-10 w-10 text-white rounded-full hover:bg-red-600 transition duration-150"
            style={{ backgroundColor: "#f05f6f" }}
          >
            <SearchIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Portal Menu */}
      {enableSuggestions && suggestions.length > 0 &&
        createPortal(
          <ul
            style={{
              top: coords.top + 5,
              left: coords.left,
              width: coords.width,
              position: "absolute",
              zIndex: 9999,
            }}
            className="bg-gray-100 border border-gray-300 shadow-lg max-h-60 overflow-y-auto rounded-md"
          >
            {suggestions.map((item, idx) => (
              <li
                key={item.formatted + idx}
                onMouseDown={(e) => {
                  e.preventDefault(); // ✅ giữ focus
                  handleSelect(item);
                }}
                className="px-4 py-3 cursor-pointer hover:bg-gray-300 text-gray-900 border-b border-gray-200 last:border-b-0 text-sm"
              >
                {item.formatted}
              </li>
            ))}
          </ul>,
          document.body
        )}

      {loading && (
        <div className="absolute top-full left-0 mt-1 text-xs text-gray-500 pl-4">
          Đang tải...
        </div>
      )}
    </div>
  );
};

export default React.memo(AutocompleteInput);