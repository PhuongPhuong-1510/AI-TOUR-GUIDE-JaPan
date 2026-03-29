import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Compass, Loader2, X } from 'lucide-react';
import { autocompleteGeoapify, reverseGeocodeGeoapify, GeoapifyFeature } from '../../services/geocodeService';

interface LocationPickerProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

const LocationPicker: React.FC<LocationPickerProps> = ({ value, onChange, placeholder }) => {
  const [suggestions, setSuggestions] = useState<GeoapifyFeature[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleInputChange = async (text: string) => {
    onChange(text);
    if (text.length < 2) {
      setSuggestions([]);
      return;
    }
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    setLoadingSuggestions(true);
    const results = await autocompleteGeoapify(text, abortControllerRef.current.signal);
    setSuggestions(results);
    setLoadingSuggestions(false);
    setShowDropdown(true);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) return alert("Trình duyệt không hỗ trợ định vị.");
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      const address = await reverseGeocodeGeoapify(latitude, longitude);
      onChange(address);
      setIsLocating(false);
      setShowDropdown(false);
    }, (err) => {
      console.error(err);
      setIsLocating(false);
    });
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      {/* ✅ Thanh location nhỏ gọn hơn */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-gray-50 bg-white relative">
        <MapPin size={16} className="text-[#FF9EAA] shrink-0" />

        <input
          type="text"
          placeholder={placeholder || "Bạn đang ở đâu?"}
          className="flex-1 text-[12.5px] outline-none bg-transparent placeholder-gray-400 text-gray-700 font-medium"
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => value.length > 1 && setShowDropdown(true)}
        />

        <div className="flex items-center shrink-0">
          {isLocating ? (
            <Loader2 size={14} className="animate-spin text-[#FF9EAA]" />
          ) : value ? (
            <button
              onClick={() => { onChange(''); setSuggestions([]); }}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors text-gray-400"
              aria-label="Xóa vị trí"
            >
              <X size={13} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGetLocation}
              className="p-1.5 text-gray-400 hover:text-[#FF9EAA] hover:bg-pink-50 rounded-full transition-all duration-300 group"
              title="Vị trí hiện tại"
              aria-label="Lấy vị trí hiện tại"
            >
              <Compass size={16} className="group-hover:rotate-90 transition-transform duration-500" />
            </button>
          )}
        </div>
      </div>

      {/* ✅ DROPDOWN nhỏ gọn hơn */}
      {showDropdown && (suggestions.length > 0 || loadingSuggestions) && (
        <div className="absolute bottom-full left-0 w-full bg-white border border-gray-100 shadow-[0_-8px_20px_rgba(0,0,0,0.08)] rounded-t-xl overflow-hidden z-[1001] animate-fadeIn">
          <div className="max-h-[190px] overflow-y-auto custom-scrollbar py-1">
            {loadingSuggestions ? (
              <div className="p-3 flex justify-center">
                <Loader2 size={16} className="animate-spin text-pink-200" />
              </div>
            ) : (
              suggestions.map((s, i) => (
                <div
                  key={i}
                  className="px-3 py-2 hover:bg-gray-50 cursor-pointer flex items-center gap-2.5 transition-colors border-b border-gray-50 last:border-0 group"
                  onClick={() => {
                    onChange(s.formatted);
                    setShowDropdown(false);
                  }}
                >
                  <MapPin size={13} className="text-gray-300 group-hover:text-[#FF9EAA]" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12.5px] text-gray-700 font-semibold truncate">
                      {s.formatted.split(',')[0]}
                    </span>
                    <span className="text-[10.5px] text-gray-400 truncate">
                      {s.formatted.split(',').slice(1).join(',').trim()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationPicker;