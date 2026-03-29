// pages/MapNavigatesPage.tsx
import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  Car,
  Bike,
  Footprints,
  ArrowLeft,
  Plane,Camera,X
} from "lucide-react";
import "leaflet/dist/leaflet.css";

import RealMap, { MapRoute } from "../components/RealMap";
import { LeafletCoord } from "../utils/geoUtils";
import Header from "../components/Header";
import RouteInputs from "../components/RouteInputs";
import RouteStepsList from "../components/RouteStepsList";
import StreetViewViewer from "../components/StreetViewViewer";


import { getRouteORS, ORSProfile } from "../services/routeService";
import { useLocation, useNavigate } from "react-router-dom";
import { reverseGeocodeGeoapify } from "../services/geocodeService"; // ✅ Import

const DEFAULT_CENTER: LeafletCoord = [35.682839, 139.759455];

interface LocationState {
  startLat?: number;
  startLon?: number;
  endLat?: number;
  endLon?: number;
}

const MapNavigatesPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState;

  // --- STATE ---
  const [startText, setStartText] = useState("");
  const [endText, setEndText] = useState("");
  const [startCoord, setStartCoord] = useState<LeafletCoord | null>(null);
  const [endCoord, setEndCoord] = useState<LeafletCoord | null>(null);
  const [selectingOnMap, setSelectingOnMap] = useState<"start" | "end" | null>(null);

  const [route, setRoute] = useState<MapRoute | null>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [transportMode, setTransportMode] = useState<ORSProfile>("driving-car");
  const [loading, setLoading] = useState(false);

  const totalDuration = route?.properties?.summary?.duration || 0;
  const totalDistance = route?.properties?.summary?.distance || 0;
  const [avoidTolls, setAvoidTolls] = useState(false);
  const [avoidHighways, setAvoidHighways] = useState(false);
  const [avoidFerries, setAvoidFerries] = useState(false);


  // Refs
  const firstRunRef = useRef(true);
  const manualComputeRef = useRef(false);
  const [show360, setShow360] = useState(false);
const [current360Coord, setCurrent360Coord] = useState<LeafletCoord | null>(null);

const handleOpenStreetView = () => {
  if (endCoord) {
    setCurrent360Coord(endCoord);
    setShow360(true);
  }
};

  // --- COMPUTE ROUTE FUNCTION ---
  const computeRoute = useCallback(
    async (
      start: LeafletCoord,
      end: LeafletCoord,
      mode: ORSProfile,
      signal?: AbortSignal
    ) => {
      // ✅ Early check
      if (signal?.aborted) {
        console.log("⚠️ Request aborted before start");
        return;
      }

      try {
        setLoading(true);

        const feat = await getRouteORS(
          start,
          end,
          mode,
          {
            avoidTolls,
            avoidHighways,
            avoidFerries
          },
          signal
        );

        // ✅ Check signal AFTER async operation
        if (signal?.aborted) {
          console.log("⚠️ Request aborted, ignoring result");
          return;
        }

        if (!feat) {
          console.warn("⚠️ No route returned from API");
          return;
        }

        // ✅ Update state only if request is still valid
        setRoute({
          geometry: feat.geometry,
          properties: feat.properties,
        } as MapRoute);

        const segs = feat.properties?.segments || [];
        const allSteps = segs.length > 0 ? segs[0].steps : [];
        const normalized = allSteps.map((s: any) => ({
          distance: s.distance,
          duration: s.duration,
          instruction: s.instruction || s.name || "",
          name: s.name || "",
        }));

        setSteps(normalized);
      } catch (err: any) {
        if (err.name === "AbortError") {
          console.log("⚠️ Request cancelled by user");
          return;
        }

        console.error("❌ computeRoute error:", err);

        if (!signal?.aborted) {
          setRoute(null);
          setSteps([]);
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [avoidTolls, avoidHighways, avoidFerries]
  );

  // --- EFFECT: Load initial state from navigation ---
  useEffect(() => {
  if (!state) return;

  const loadReverseFromState = async () => {
    // --- START ---
    if (state.startLat !== undefined && state.startLon !== undefined) {
      const coord: LeafletCoord = [state.startLat, state.startLon];
      setStartCoord(coord);

      try {
        const address = await reverseGeocodeGeoapify(
          state.startLat,
          state.startLon
        );
        setStartText(address || `${state.startLat.toFixed(6)}, ${state.startLon.toFixed(6)}`);
      } catch {
        setStartText(`${state.startLat.toFixed(6)}, ${state.startLon.toFixed(6)}`);
      }
    }

    // --- END ---
    if (state.endLat !== undefined && state.endLon !== undefined) {
      const coord: LeafletCoord = [state.endLat, state.endLon];
      setEndCoord(coord);

      try {
        const address = await reverseGeocodeGeoapify(
          state.endLat,
          state.endLon
        );
        setEndText(address || `${state.endLat.toFixed(6)}, ${state.endLon.toFixed(6)}`);
      } catch {
        setEndText(`${state.endLat.toFixed(6)}, ${state.endLon.toFixed(6)}`);
      }
    }
  };

  loadReverseFromState();
}, [state]);



  // --- EFFECT: Auto-compute route when coords change ---
  useEffect(() => {
    if (firstRunRef.current || manualComputeRef.current) {
      firstRunRef.current = false;
      return;
    }

    if (!startCoord || !endCoord) return;

    const controller = new AbortController();

    computeRoute(startCoord, endCoord, transportMode, controller.signal);

    return () => controller.abort();
  }, [
    startCoord,
    endCoord,
    transportMode,
    avoidTolls,
    avoidHighways,
    avoidFerries, // ✅ THÊM 3 CÁI NÀY
    computeRoute
  ]);

  // --- HANDLER: Manual compute (button click) ---
  const handleRouteInputsCompute = async (
    start: LeafletCoord,
    end: LeafletCoord,
    mode: ORSProfile
  ) => {
    console.log("🔘 Manual compute triggered");

    manualComputeRef.current = true;
    setLoading(true);

    setStartCoord(start);
    setEndCoord(end);
    setTransportMode(mode);

    const controller = new AbortController();

    try {
      await computeRoute(start, end, mode, controller.signal);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
      manualComputeRef.current = false;
    }
  };

  // --- HANDLER: Transport mode change ---
  const handleModeChange = (mode: ORSProfile) => setTransportMode(mode);

  // --- HANDLER: Map click ---
  const handleMapClick = useCallback(
    async (latlng: LeafletCoord) => {
      if (!selectingOnMap) return;

      const [lat, lon] = latlng;

      try {
        // --- 1. Lấy địa chỉ bằng Geoapify reverse geocode ---
        const address = await reverseGeocodeGeoapify(lat, lon);

        // --- 2. Cập nhật tọa độ + text input ---
        if (selectingOnMap === "start") {
          setStartCoord(latlng);
          setStartText(address); // ✅ Địa chỉ được cập nhật
        } else if (selectingOnMap === "end") {
          setEndCoord(latlng);
          setEndText(address);
        }

        // --- 3. Reset selectingOnMap ---
        setSelectingOnMap(null);
      } catch (err) {
        console.error("❌ Reverse geocode failed", err);
        // Fallback: hiển thị tọa độ nếu lỗi
        const fallback = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
        if (selectingOnMap === "start") {
          setStartCoord(latlng);
          setStartText(fallback);
        } else if (selectingOnMap === "end") {
          setEndCoord(latlng);
          setEndText(fallback);
        }
        setSelectingOnMap(null);
      }
    },
    [selectingOnMap]
  );


  // --- UI: Mode Tab ---
  const renderModeTab = (
    Icon: any,
    label: string,
    mode: ORSProfile | null,
    disabled: boolean = false
  ) => {
    const isActive = mode !== null ? transportMode === mode : false;
    return (
      <button
        onClick={mode !== null ? () => handleModeChange(mode) : undefined}
        disabled={disabled || loading}
        className={`flex flex-col items-center justify-center w-[70px] h-[80px] rounded-2xl transition-all duration-200
          ${isActive
            ? "bg-red-50 text-[#f05f6f] shadow-sm transform scale-105 font-bold"
            : "text-gray-400 hover:bg-white/60"
          }
          ${disabled ? "opacity-40 cursor-not-allowed" : ""}
        `}
      >
        <Icon className={`w-8 h-8 mb-2 ${isActive ? "stroke-[2.5px]" : "stroke-2"}`} />
        <span className="text-xs">{label}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF0F5] relative font-sans flex flex-col overflow-hidden">
      {/* HEADER */}
      <div className="fixed top-0 left-0 w-full z-50 bg-white/60 backdrop-blur-sm shadow-sm">
        <Header />
      </div>

      {/* BODY CONTAINER */}
      <div className="flex-1 pt-24 pb-8 px-4 w-full max-w-[1400px] mx-auto flex flex-col md:flex-row gap-6 items-stretch h-screen">
        {/* --- LEFT CARD --- */}
        <div className="w-full md:w-[420px] bg-white rounded-[32px] shadow-xl p-6 flex flex-col z-10 shrink-0 max-h-[calc(100vh-120px)]">
          {/* Back & Title */}
          <div className="flex items-center gap-3 mb-6 shrink-0">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-100 rounded-full text-gray-500"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-2xl font-bold text-gray-700">Tìm Đường</h2>
          </div>

          {/* Mode Tabs */}
          <div className="flex justify-between items-center mb-6 px-1 shrink-0">
            {renderModeTab(Footprints, "Đi bộ", "foot-walking")}
            {renderModeTab(Car, "Ô tô", "driving-car")}
            {renderModeTab(Bike, "Xe đạp", "cycling-regular")}
            {renderModeTab(Plane, "Bay", null, true)}
          </div>
          <div className="flex gap-4 mt-3 text-sm">
            <label className="flex items-center gap-2 text-gray-600 font-medium cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 accent-rose-300"
                checked={avoidTolls}
                onChange={(e) => setAvoidTolls(e.target.checked)}
              />
              Tránh trạm thu phí
            </label>

            <label className="flex items-center gap-2 text-gray-600 font-medium cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 accent-rose-300"
                checked={avoidHighways}
                onChange={(e) => setAvoidHighways(e.target.checked)}
              />
              Tránh đường cao tốc
            </label>

            <label className="flex items-center gap-2 text-gray-600 font-medium cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 accent-rose-300"
                checked={avoidFerries}
                onChange={(e) => setAvoidFerries(e.target.checked)}
              />
              Tránh phà
            </label>
          </div>



          {/* Inputs */}
          <div className="w-full shrink-0">
            <RouteInputs
              startText={startText}
              setStartText={setStartText}
              endText={endText}
              setEndText={setEndText}
              startCoord={startCoord}
              setStartCoord={setStartCoord}
              endCoord={endCoord}
              setEndCoord={setEndCoord}
              selectingOnMap={selectingOnMap}
              setSelectingOnMap={setSelectingOnMap}
              computeRoute={handleRouteInputsCompute}
              totalDuration={totalDuration}
              totalDistance={totalDistance}
              loading={loading}
            />

            {endCoord && (
    <button
      onClick={handleOpenStreetView}
      className="mt-4 w-full flex items-center justify-center gap-2 py-3 bg-cyan-500 text-white rounded-2xl font-bold hover:bg-cyan-600 shadow-lg shadow-cyan-100 transition-all active:scale-95"
    >
      <Camera className="w-5 h-5" /> Xem phố 360° tại điểm đến
    </button>
  )}
          </div>


          {/* Route Steps */}
          {steps.length > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-100 flex-1 overflow-y-auto custom-scrollbar">
              <h3 className="font-bold text-gray-700 mb-3 sticky top-0 bg-white z-10">
                Chi tiết lộ trình
              </h3>
              <RouteStepsList steps={steps} selectingOnMap={selectingOnMap} />
            </div>
          )}
        </div>

        {/* --- RIGHT CARD: MAP --- */}
        <div className="flex-grow relative min-h-[500px] bg-white rounded-[32px] shadow-xl overflow-hidden border-[6px] border-white">
          <RealMap
            center={(startCoord || endCoord || DEFAULT_CENTER) as LeafletCoord}
            startCoord={startCoord}
            endCoord={endCoord}
            route={route}
            onMapClick={handleMapClick}
          />
          
        </div>
      </div>
      {show360 && current360Coord && (
    <div className="fixed inset-0 z-[9999] bg-black/95 p-4 md:p-10 flex flex-col animate-in fade-in duration-300">
      <div className="flex justify-between items-center mb-4 text-white">
        <div className="flex flex-col">
          <span className="text-cyan-400 text-xs font-bold uppercase tracking-widest">Street View 360°</span>
          <h3 className="text-xl font-bold truncate max-w-[250px] md:max-w-md">
            {endText || "Vị trí đã chọn"}
          </h3>
        </div>
        <button 
          onClick={() => setShow360(false)} 
          className="p-3 bg-white/10 hover:bg-red-500 text-white rounded-full transition-colors flex items-center gap-2"
        >
          <span className="hidden md:inline">Đóng</span>
          <X className="w-6 h-6" />
        </button>
      </div>
      
      <div className="flex-1 relative rounded-[32px] overflow-hidden border-2 border-white/10 shadow-2xl">
        <StreetViewViewer lat={current360Coord[0]} lon={current360Coord[1]} />
      </div>
      
      <p className="text-gray-500 text-center text-xs mt-4">
        Sử dụng chuột hoặc ngón tay để xoay 360°. Nhấn mũi tên trên mặt đất để di chuyển.
      </p>
    </div>
  )}
    </div>
  );
};

export default MapNavigatesPage;