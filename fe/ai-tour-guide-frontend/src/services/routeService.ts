// services/routeService.ts
import { toGeoJSON, LeafletCoord } from "../utils/geoUtils";

export type Coord = [number, number];
export type ORSProfile = "driving-car" | "cycling-regular" | "foot-walking";

const ORS_API_KEY = process.env.NEXT_PUBLIC_ORS_API_KEY || "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImRlMzhhNjI5ZmFlODQyOTc5NDgwMmM5N2E1MGU4NDI4IiwiaCI6Im11cm11cjY0In0=";
export interface RouteOptions {
  avoidTolls: boolean;    // Tránh trạm thu phí
  avoidHighways: boolean; // Tránh cao tốc
  avoidFerries: boolean;  // Tránh phà
}
export async function getRouteORS(
  start: LeafletCoord,
  end: LeafletCoord,
  profile: ORSProfile,
  options?: RouteOptions,
  signal?: AbortSignal // 2. Thêm tham số signal để hủy request cũ
) {
  // 3. Kiểm tra Key chặt chẽ. Nếu không có Key -> Dừng ngay.
  if (!ORS_API_KEY) {
    console.error("❌ CRITICAL: Missing ORS_API_KEY in .env.local");
    return null;
  }
  const avoid_features: string[] = [];
  if (options?.avoidTolls) avoid_features.push("tollways");
  if (options?.avoidHighways) avoid_features.push("highways");
  if (options?.avoidFerries) avoid_features.push("ferries");

  const url = `https://api.openrouteservice.org/v2/directions/${profile}/geojson`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: ORS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        coordinates: [
          toGeoJSON(start), // ✅ Logic này của em đã Chuẩn (convert sang [Lng, Lat])
          toGeoJSON(end),
        ],
        options: {
          avoid_features: avoid_features.length > 0 ? avoid_features : undefined
        },
        instructions: true,
        language: "vi",
      }),
      signal, // 4. Truyền signal vào fetch để browser tự hủy request nếu cần
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`ORS error ${res.status}: ${txt}`);
    }
    
    const data = await res.json();
    return data.features?.[0] || null;

  } catch (error: any) {
    // 5. Nếu lỗi do chính mình hủy (Abort) thì không cần log error đỏ lòm
    if (error.name === 'AbortError') {
      console.log("⚠️ Route request cancelled by user (new input)");
      return null;
    }
    console.error("getRouteORS failed", error);
    return null;
  }
}