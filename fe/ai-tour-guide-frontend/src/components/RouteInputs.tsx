// src/components/RouteInputs.tsx
import React, { useCallback } from "react";
import { Target } from "lucide-react";
import { formatTime, formatDistance } from "../utils/formatters";
import { LeafletCoord } from "../utils/geoUtils";
import AutocompleteInput from "./AutocompleteInput";
import { GeoapifyFeature } from "../services/geocodeService";
import { ORSProfile } from "../services/routeService";

interface RouteInputsProps {
    // 👇 QUAN TRỌNG: Phải nhận State từ Cha truyền xuống
    // Để khi Click Map, Cha có thể update text này được
    startText: string;
    setStartText: (text: string) => void;
    endText: string;
    setEndText: (text: string) => void;

    startCoord: LeafletCoord | null;
    setStartCoord: (coord: LeafletCoord | null) => void;
    endCoord: LeafletCoord | null;
    setEndCoord: (coord: LeafletCoord | null) => void;

    selectingOnMap: "start" | "end" | null;
    setSelectingOnMap: (val: "start" | "end" | null) => void;

    computeRoute: (start: LeafletCoord, end: LeafletCoord, mode: ORSProfile) => Promise<void>;
    totalDuration: number;
    totalDistance: number;
    loading: boolean;
}


const RouteInputs: React.FC<RouteInputsProps> = ({
    
    startText, setStartText, endText, setEndText,
    startCoord, setStartCoord, endCoord, setEndCoord,
    selectingOnMap, setSelectingOnMap,
    computeRoute, totalDuration, totalDistance,
    loading,
}) => {
      const [activeInput, setActiveInput] = React.useState<"start" | "end" | null>(null);


    const handleComputeClick = () => {
        if (startCoord && endCoord) {
            computeRoute(startCoord, endCoord, "driving-car");
        }
    };

    // ✅ Dùng useCallback để tối ưu hiệu năng
    const handleSelectStart = useCallback((f: GeoapifyFeature) => {
        setStartText(f.formatted); // Update text
        setStartCoord([f.lat, f.lon]); // Update coord
        if (selectingOnMap === "start") setSelectingOnMap(null);
    }, [setStartText, setStartCoord, selectingOnMap, setSelectingOnMap]);

    const handleSelectEnd = useCallback((f: GeoapifyFeature) => {
        setEndText(f.formatted);
        setEndCoord([f.lat, f.lon]);
        if (selectingOnMap === "end") setSelectingOnMap(null);
    }, [setEndText, setEndCoord, selectingOnMap, setSelectingOnMap]);

    return (
        <div className="mt-4 space-y-3">
            {/* START */}
            <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-green-600 flex-shrink-0" />
                <div className="flex-grow">
                    <div className="text-xs text-gray-500">Bắt đầu</div>
                    <AutocompleteInput
                        value={startText}
                        isUserTyping={activeInput === 'start'} 
        onChange={(val) => {
            setActiveInput('start'); // Đánh dấu đang gõ ô Start
            setStartText(val);
        }}
        onSelect={(f) => {
            setActiveInput(null); // Reset khi chọn xong
            handleSelectStart(f);
        }}
                        placeholder="Vị trí bắt đầu"
                        disabled={selectingOnMap === "start"}
                        showSearchButton={false}
                    />

                </div>
                <button
                    className={`text-sm ${selectingOnMap === 'start' ? 'text-red-500 font-bold' : 'text-blue-600'} hover:underline`}
                    onClick={() => setSelectingOnMap(selectingOnMap === 'start' ? null : 'start')}
                >
                    {selectingOnMap === 'start' ? 'Hủy' : 'Dùng bản đồ'}
                </button>
            </div>

            {/* END */}
            <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                <div className="flex-grow">
                    <div className="text-xs text-gray-500">Kết thúc</div>
                    <AutocompleteInput
                        value={endText}
                        isUserTyping={activeInput === 'end'}
        onChange={(val) => {
            setActiveInput('end'); // Đánh dấu đang gõ ô End
            setEndText(val);
        }}
        onSelect={(f) => {
            setActiveInput(null); // Reset khi chọn xong
            handleSelectEnd(f);
        }}
                        placeholder="Vị trí kết thúc"
                        disabled={selectingOnMap === "end"}
                    />

                </div>
                <button
                    className={`text-sm ${selectingOnMap === 'end' ? 'text-red-500 font-bold' : 'text-blue-600'} hover:underline`}
                    onClick={() => setSelectingOnMap(selectingOnMap === 'end' ? null : 'end')}
                >
                    {selectingOnMap === 'end' ? 'Hủy' : 'Dùng bản đồ'}
                </button>
            </div>

            {/* INFO & BUTTON */}
            <div className="flex items-center justify-between mt-3 text-sm pt-2">
                <div className="flex items-center space-x-2">
                    <Target className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-gray-800">{formatTime(totalDuration)}</span>
                    <span className="text-gray-500">· {formatDistance(totalDistance)}</span>
                </div>

                <button
                    className="text-white bg-blue-600 px-4 py-2 rounded-lg font-semibold shadow-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                    onClick={handleComputeClick}
                    disabled={!startCoord || !endCoord || loading}
                >
                    {loading ? "Đang tải..." : "Tìm Đường"}
                </button>
            </div>
        </div>
    );
};

export default RouteInputs;