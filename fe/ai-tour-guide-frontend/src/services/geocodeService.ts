// services/geocodeService.ts
import axios from "axios";
import { LeafletCoord } from "../utils/geoUtils";
// Sử dụng API key, fallback tạm nếu chưa set env
const GEOAPIFY_API_KEY = process.env.NEXT_PUBLIC_GEOAPIFY_KEY || "0bb88852c7f74aea9776032fea4efaaa";

// --- Interfaces ---
export interface GeoapifyFeature {
    formatted: string;
    lat: number;
    lon: number;
}

export interface NearbyPlace {
    id: string;
    name: string;
    distance: number; // mét
    location: string;
    category: string; // ví dụ: "food", "temple", "castle", "museum"
    lat: number;   // tọa độ lat
    lon: number;   // tọa độ lon
}

// --- Geocode: text -> Lat/Lon ---
export const geocodeGeoapify = async (text: string): Promise<LeafletCoord | null> => {
    try {
        const res = await axios.get(`https://api.geoapify.com/v1/geocode/search`, {
            params: { text, apiKey: process.env.NEXT_PUBLIC_GEOAPIFY_KEY, limit: 1 },
        });
        const f = res.data.features?.[0];
        if (!f) return null;
        return [f.properties.lat, f.properties.lon];
    } catch (err) {
        console.error("geocodeGeoapify error", err);
        return null;
    }
};


// --- Autocomplete: text -> gợi ý danh sách ---
export const autocompleteGeoapify = async (
    text: string,
    signal?: AbortSignal
): Promise<GeoapifyFeature[]> => {
    try {
        const res = await axios.get(`https://api.geoapify.com/v1/geocode/autocomplete`, {
            params: { text, apiKey: GEOAPIFY_API_KEY, limit: 5 },
            signal, // ✅ truyền signal vào axios
        });
        return res.data.features.map((f: any) => ({
            formatted: f.properties.formatted,
            lat: f.properties.lat,
            lon: f.properties.lon,
        }));
    } catch (err) {
        if (axios.isCancel(err)) return []; // Cách đúng để check cancel trong axios
        console.error(err);
        return [];
    }
};
// --- Lấy địa điểm gần với tọa độ (lat/lon), filter theo phong cách Nhật ---
export const getNearbyJapanesePlaces = async (
    lat: number,
    lon: number,
    radius: number 
): Promise<NearbyPlace[]> => {
    try {
        console.log(`[GeoService] Searching places at Lat: ${lat}, Lon: ${lon}, Radius: ${radius}m`);

        const res = await axios.get(`https://api.geoapify.com/v2/places`, {
            params: {
                categories: "tourism,catering,leisure",
                filter: `circle:${lon},${lat},${radius}`,
                bias: `proximity:${lon},${lat}`,
                limit: 3,
                lang: "ja",
                apiKey: GEOAPIFY_API_KEY,
            },
        });

        console.log("[GeoService] Geoapify raw response features count:", res.data.features ? res.data.features.length : 0);

        return res.data.features.map((f: any) => ({
            id: f.properties.place_id || f.properties.osm_id || f.properties.name,
            name: f.properties.name || "Địa điểm",
            distance: f.properties.distance || 0,
            location: f.properties.address_line1 || f.properties.city || "Gần bạn",
            category: f.properties.categories || "other",
            lat: f.properties.lat,   // thêm vào đây
            lon: f.properties.lon,   // thêm vào đây
        }));
    } catch (err) {
        console.error("[GeoService] getNearbyJapanesePlaces error:", err);
        return [];
    }
};

export const reverseGeocodeGeoapify = async (
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<string> => {
  try {
    const res = await axios.get(`https://api.geoapify.com/v1/geocode/reverse`, {
      params: {
        lat,
        lon,
        apiKey: GEOAPIFY_API_KEY,
        lang: 'vi',  // hoặc 'en' nếu muốn tiếng Anh
        limit: 1,
      },
      signal,
    });

    const props = res.data.features?.[0]?.properties;
    if (!props) {
      console.warn("⚠️ Reverse geocode: No result, fallback to coordinates");
      return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }

    // --- 1. Lấy địa chỉ đầy đủ ưu tiên: house_number + street + city + state + country ---
    let parts = [
      props.house_number,
      props.street,
      props.suburb,
      props.city || props.town || props.village,
      props.state,
      props.country,
    ];

    // --- 2. Loại bỏ undefined / null / rỗng ---
    parts = parts.filter((p: string | undefined) => p && p.trim().length > 0);

    // --- 3. Nối lại thành chuỗi, phân cách bằng dấu phẩy ---
    let fullAddress = parts.join(", ");

    // --- 4. Loại bỏ các hậu tố rườm rà (tùy chỉnh) ---
    const removeList = [
      " Prefecture", " Province", " City", " District", " Ward", " Town", " Village",
      "-shi", "-ku", "-to", "-fu", "-ken", "-machi", "-cho", "-mura",
      "Tỉnh ", "Thành phố ", "Quận ", "Huyện ",
    ];

    removeList.forEach((word) => {
      fullAddress = fullAddress.replace(new RegExp(word, "gi"), "");
    });

    fullAddress = fullAddress.trim();

    // --- 5. Fallback nếu rỗng ---
    if (!fullAddress) {
      return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }

    return fullAddress;
  } catch (err: any) {
    if (axios.isCancel(err)) {
      console.log("⚠️ Reverse geocode cancelled");
      return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }
    console.error("❌ Reverse geocode error:", err);
    return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  }
};