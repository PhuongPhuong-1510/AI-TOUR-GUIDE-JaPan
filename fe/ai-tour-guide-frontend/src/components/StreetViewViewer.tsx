// src/components/StreetViewViewer.tsx
// src/components/StreetViewViewer.tsx
import React, { useEffect, useRef } from 'react';
import { Viewer } from 'mapillary-js';
import 'mapillary-js/dist/mapillary.css';

const StreetViewViewer: React.FC<{ lat: number; lon: number }> = ({ lat, lon }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const MAPILLARY_TOKEN = 'MLY|34216936934617630|e6554d15fdad34ba4ccc44867bced6db';

  useEffect(() => {
    if (!containerRef.current) return;

    const viewer = new Viewer({
      accessToken: MAPILLARY_TOKEN,
      container: containerRef.current,
      // Quan trọng: Thêm component xác định hướng nhìn ban đầu
      component: { cover: false, direction: true }
    });

    // Ép kiểu longitude/latitude về số thực để tránh lỗi API
    const l_lat = parseFloat(lat.toString());
    const l_lon = parseFloat(lon.toString());

    // API Mapillary yêu cầu lon (kinh độ) trước lat (vĩ độ)
    const url = `https://graph.mapillary.com/images?access_token=${MAPILLARY_TOKEN}&fields=id&is_panorama=true&closeto=${l_lon},${l_lat}&limit=1`;

    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.data && data.data.length > 0) {
          //moveTo nhận ID dạng String
          viewer.moveTo(data.data[0].id).catch(e => console.error("Lỗi di chuyển:", e));
        } else {
          console.warn("Không tìm thấy ảnh tại tọa độ này.");
        }
      })
      .catch(err => console.error("Lỗi kết nối API:", err));

    return () => viewer.remove();
  }, [lat, lon]);

  // Đảm bảo div có kích thước cụ thể
  return (
    <div 
      ref={containerRef} 
      className="mapillary-viewer"
      style={{ width: '100%', height: '100%', minHeight: '400px', backgroundColor: '#1a1a1a' }} 
    />
  );
};
export default StreetViewViewer;