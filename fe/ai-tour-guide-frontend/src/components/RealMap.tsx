// src/components/RealMap.tsx
import React, { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L, { LatLngExpression, LatLngTuple } from "leaflet";
import "leaflet/dist/leaflet.css";
import { startIcon, endIcon } from "../utils/mapIcons";

// Import các hàm chuẩn hóa tọa độ (đảm bảo em đã tạo file này như hướng dẫn trước)
import {
  toLeafletPath,
  LeafletCoord,
  GeoJSONCoord
} from "../utils/geoUtils";

// --- Cấu hình Icon cho Leaflet (Fix lỗi mất icon mặc định) ---
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// --- Types ---
export interface MapRoute {
  // geometry coordinates from ORS (GeoJSON: [lon, lat])
  geometry?: {
    coordinates: number[][]; // Chúng ta sẽ coi đây là GeoJSONCoord[]
  };
  properties?: any;
}

export interface RealMapProps {
  center: LeafletCoord;
  startCoord: LeafletCoord | null;
  endCoord: LeafletCoord | null;
  route: MapRoute | null;
  onMapClick: (coord: LeafletCoord) => void;
  zoom?: number;
  showZoomControl?: boolean;


  arPlaces?: any[]; // Danh sách bưu thiếp AR
  onARMarkerClick?: (place: any) => void; // Hàm xử lý khi bấm vào bưu thiếp
}

// --- Component điều khiển Logic Map (MapController) ---
// src/components/RealMap.tsx
const MapController: React.FC<{
  center: LeafletCoord;
  startCoord: LeafletCoord | null;
  endCoord: LeafletCoord | null;
  route: MapRoute | null;
  onMapClick: (coord: LeafletCoord) => void;
}> = ({ center, startCoord, endCoord, route, onMapClick }) => {
  const map = useMap();
  const isFirstRender = useRef(true);
  const hasRouteRef = useRef(false);

  // 1. Click handler
  useMapEvents({
    click(e) {
      onMapClick([e.latlng.lat, e.latlng.lng]);
    },
  });

  // 2. Initial setup (chạy 1 lần)
  useEffect(() => {
    if (isFirstRender.current) {
      map.setView(center as LatLngExpression, 13);
      isFirstRender.current = false;
    }
  }, [map]);

  // 3. Route handling
  useEffect(() => {
    if (!route?.geometry?.coordinates?.length) {
      hasRouteRef.current = false;
      return;
    }

    if (!hasRouteRef.current) {
      const leafletCoords = toLeafletPath(route.geometry.coordinates as GeoJSONCoord[]);
      const bounds = L.latLngBounds(leafletCoords);

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50] });
        hasRouteRef.current = true;
      }
    }
  }, [route, map]);

  // 4. ✅ Point handling - FIXED VERSION
  useEffect(() => {
    // Ưu tiên route
    if (route?.geometry?.coordinates?.length) {
      return;
    }

    // Có 2 điểm → Fit bounds
    if (startCoord && endCoord) {
      const bounds = L.latLngBounds([
        startCoord as LatLngTuple,
        endCoord as LatLngTuple,
      ]);

      if (bounds.isValid()) {
        const currentBounds = map.getBounds();
        const needsUpdate = 
          !currentBounds.contains(startCoord as LatLngTuple) || 
          !currentBounds.contains(endCoord as LatLngTuple);
        
        if (needsUpdate) {
          map.fitBounds(bounds, { padding: [100, 100], maxZoom: 15 });
        }
      }
      return;
    }

    // Chỉ có 1 điểm → Fly to
    const currentBounds = map.getBounds();
    
    if (startCoord) {
      const isVisible = currentBounds.contains(startCoord as LatLngTuple);
      if (!isVisible) {
        map.flyTo(startCoord as LatLngTuple, 14, { duration: 0.5 });
      }
    } else if (endCoord) {
      const isVisible = currentBounds.contains(endCoord as LatLngTuple);
      if (!isVisible) {
        map.flyTo(endCoord as LatLngTuple, 14, { duration: 0.5 });
      }
    }
  }, [map, route, startCoord, endCoord]); // ✅ ĐẦY ĐỦ DEPENDENCIES

  return null;
};

// --- Main Component ---
const RealMap: React.FC<RealMapProps> = ({
  center,
  startCoord,
  endCoord,
  route,
  onMapClick,
  zoom = 13,
  showZoomControl = true,
  arPlaces = [], 
  onARMarkerClick,
}) => {

  // Tính toán Polyline (Đường đi) - Sử dụng useMemo để tối ưu
  const routeLine = useMemo(() => {
    if (!route?.geometry?.coordinates) return [];

    // ✅ QUAN TRỌNG: Chuyển đổi GeoJSON [Lon, Lat] -> Leaflet [Lat, Lon]
    return toLeafletPath(route.geometry.coordinates as GeoJSONCoord[]);
  }, [route]);

  return (
    <MapContainer
      center={center as LatLngExpression}
      zoom={zoom}
      scrollWheelZoom={true}
      // 👇 Ép thêm minHeight để bản đồ không bao giờ bị xẹp xuống 0px
      style={{ width: "100%", height: "100%", minHeight: "80vh" }} 
      zoomControl={showZoomControl}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />

      <MapController
        center={center}
        startCoord={startCoord}
        endCoord={endCoord}
        route={route}
        onMapClick={onMapClick}
      />

      {/* Marker Bắt đầu */}
      {startCoord && (
        <Marker
          position={startCoord as LatLngExpression}
          icon={startIcon}
        />
      )}

      {/* Marker Kết thúc */}
      {endCoord && (
        <Marker
          position={endCoord as LatLngExpression}
          icon={endIcon}
        />
      )}

      {/* Rải các bưu thiếp AR lên bản đồ */}
      {arPlaces && arPlaces.map((place) => (
        <Marker
          key={place.id}
          position={[place.lat, place.lng] as LatLngExpression}
          eventHandlers={{
            click: () => {
              if (onARMarkerClick) onARMarkerClick(place);
            },
          }}
        >
          {/* Bạn có thể tạo 1 custom icon hình hộp quà ở đây sau, tạm thời dùng marker mặc định của Leaflet */}
        </Marker>
      ))}

      {/* Đường đi (Polyline) */}
      {routeLine.length > 0 && (
        <Polyline
          positions={routeLine}
          pathOptions={{ color: 'blue', weight: 6, opacity: 0.7 }}
        />
      )}
    </MapContainer>
  );
};

export default React.memo(RealMap);