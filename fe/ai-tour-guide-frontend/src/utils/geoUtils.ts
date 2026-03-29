// src/utils/geoUtils.ts

// 1. Định nghĩa Type rõ ràng để không bị nhầm
export type LeafletCoord = [number, number]; // [Vĩ độ, Kinh độ] - Dùng cho UI, Map
export type GeoJSONCoord = [number, number]; // [Kinh độ, Vĩ độ] - Dùng cho API, Data lưu trữ

// 2. Hàm chuyển đổi: Từ UI (Lat, Lon) -> Gửi lên API (Lon, Lat)
export const toGeoJSON = (coord: LeafletCoord): GeoJSONCoord => {
  return [coord[1], coord[0]];
};

// 3. Hàm chuyển đổi: Từ API (Lon, Lat) -> Hiển thị lên Map (Lat, Lon)
export const toLeaflet = (coord: GeoJSONCoord): LeafletCoord => {
  return [coord[1], coord[0]];
};

// 4. Hàm chuyển đổi cả một mảng đường đi (dành cho Polyline)
export const toLeafletPath = (coords: GeoJSONCoord[]): LeafletCoord[] => {
  return coords.map(toLeaflet);
};