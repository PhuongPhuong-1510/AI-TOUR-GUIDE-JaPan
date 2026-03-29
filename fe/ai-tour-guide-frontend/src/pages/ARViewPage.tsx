import React, { useState, useRef, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { ARButton, XR, useHitTest, useXREvent } from '@react-three/xr';
import { Text, Sparkles, useVideoTexture } from '@react-three/drei';
import * as THREE from 'three';

// 🎯 COMPONENT 1: VÒNG TRÒN QUÉT ĐỊA HÌNH (Radar Sci-Fi)
const Reticle = ({ onPlace }: { onPlace: (pos: THREE.Vector3) => void }) => {
  const reticleRef = useRef<THREE.Group>(null);

  useHitTest((hitMatrix, hit) => {
    if (hitMatrix && reticleRef.current) {
      reticleRef.current.visible = true;
      reticleRef.current.matrix.copy(hitMatrix);
    } else if (reticleRef.current) {
      reticleRef.current.visible = false;
    }
  });

  useXREvent('select', () => {
    if (reticleRef.current && reticleRef.current.visible) {
      const position = new THREE.Vector3();
      position.setFromMatrixPosition(reticleRef.current.matrix);
      onPlace(position);
    }
  });

  return (
    <group ref={reticleRef} matrixAutoUpdate={false} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.15, 0.2, 32]} />
        <meshBasicMaterial color="#00ffff" wireframe={true} opacity={0.8} transparent />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.06, 0.08, 16]} />
        <meshBasicMaterial color="#00ffff" />
      </mesh>
    </group>
  );
};

// 🎬 COMPONENT 2: TRÌNH PHÁT VIDEO HOLOGRAM
const VideoPerson = () => {
  // R3F tự động load video từ thư mục public/hologram.mp4
  // Đã bật tiếng (muted: false)
  const texture = useVideoTexture("/hologram.mp4", { muted: false });

  return (
    <mesh position={[0, 0, 0.01]}> {/* Đẩy video nổi lên trước mặt kính một chút */}
      {/* Tỷ lệ khung hình dọc cho người (Cao 0.45m, Ngang 0.25m) */}
      <planeGeometry args={[0.25, 0.45]} />
      <meshBasicMaterial 
        map={texture} 
        transparent={true} 
        side={THREE.DoubleSide} 
        // Ma thuật ở đây: Trộn ánh sáng làm Nền đen của video sẽ bốc hơi!
        blending={THREE.AdditiveBlending} 
        depthWrite={false}
      />
    </mesh>
  );
};

// 🌟 COMPONENT 3: MÀN HÌNH PHẲNG XANH DƯƠNG (Đã comeback!)
const AnimatedHologram = ({ place }: { place: any }) => {
  const hologramRef = useRef<THREE.Group>(null);

  // Vòng lặp Animation: Chỉ giữ lại hiệu ứng lơ lửng
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (hologramRef.current) {
      // Cách mặt phẳng 30cm (0.3m) để không bị bay lên trần nhà
      hologramRef.current.position.y = 0.3 + Math.sin(t * 2) * 0.02;
    }
  });

  return (
    <group ref={hologramRef}>
      <mesh>
        {/* MẶT KÍNH PHẲNG ĐÃ QUAY LẠI: Kéo dài chiều cao lên 0.5 để chứa vừa video người */}
        <planeGeometry args={[0.6, 0.5]} />
        
        {/* LỚP KÍNH XANH DƯƠNG NHẠT & HÒA TRỘN ÁNH SÁNG */}
        <meshBasicMaterial 
          color="#0088ff" 
          transparent={true} 
          opacity={0.3} 
          side={THREE.DoubleSide} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false}
        />

        {/* BỤI DỮ LIỆU */}
        <Sparkles count={150} scale={0.65} size={1.5} speed={0.4} opacity={1} color="#00ffff" />
        
        {/* 🎬 GỌI VIDEO RA GIỮA MÀN HÌNH */}
        <Suspense fallback={
          <Text position={[0, 0, 0.01]} fontSize={0.03} color="#00ffff">
            Đang tải dữ liệu ba chiều...
          </Text>
        }>
          <VideoPerson />
        </Suspense>

        {/* CHỮ HIỂN THỊ NỘI DUNG - Đẩy xuống dưới cùng */}
        <Text 
          position={[0, -0.2, 0.01]} 
          fontSize={0.035} 
          color="#ffffff" 
          maxWidth={0.5} 
          textAlign="center" 
          anchorX="center" 
          anchorY="middle"
        >
          {place.content}
          <meshBasicMaterial attach="material" color="#ffffff" />
        </Text>
      </mesh>
    </group>
  );
};

// 🚀 COMPONENT 4: MÀN HÌNH AR CHÍNH
const ARViewPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const place = location.state?.place || { content: "KHỞI TẠO DỮ LIỆU THÀNH CÔNG." };

  const [postcardPos, setPostcardPos] = useState<THREE.Vector3 | null>(null);

  if (!place) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-900 text-white">
        <button onClick={() => navigate("/explore")} className="px-6 py-2 bg-cyan-600 rounded-full font-bold uppercase tracking-widest shadow-[0_0_15px_#00ffff]">
          Ngắt Kết Nối
        </button>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen relative bg-black overflow-hidden font-mono">
      {/* Nút thoát UI Hacker */}
      <button
        onClick={() => { window.location.href = "/explore"; }}
        className="absolute top-6 left-6 z-[100] bg-black/40 border border-cyan-500 text-cyan-400 px-4 py-2 rounded-lg font-bold backdrop-blur-md shadow-[0_0_10px_rgba(0,255,255,0.3)] uppercase tracking-widest"
      >
        [X] Thoát
      </button>

      {/* Thanh trạng thái UI Sci-Fi */}
      <div className="absolute top-24 w-full text-center z-[50] pointer-events-none">
        <p className="text-cyan-300 bg-cyan-950/50 border border-cyan-400/50 inline-block px-5 py-2 rounded-none backdrop-blur-md shadow-[0_0_15px_rgba(0,255,255,0.4)] uppercase text-sm tracking-[0.2em]">
          {!postcardPos ? "▶ ĐANG QUÉT MẶT PHẲNG..." : "▶ HOLOGRAM ĐÃ ĐƯỢC CỐ ĐỊNH"}
        </p>
      </div>

      <ARButton sessionInit={{ requiredFeatures: ['hit-test'] }} />

      <Canvas>
        <XR>
          <ambientLight intensity={1.5} />
          <directionalLight position={[10, 10, 10]} intensity={2} />
          
          {!postcardPos && <Reticle onPlace={(pos) => setPostcardPos(pos)} />}

          {postcardPos && (
            <group position={postcardPos}>
               <AnimatedHologram place={place} />
            </group>
          )}

        </XR>
      </Canvas>
    </div>
  );
};

export default ARViewPage;