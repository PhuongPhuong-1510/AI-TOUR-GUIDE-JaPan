import React, { useState, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ARButton, XR, useHitTest, useXREvent } from '@react-three/xr';
import { Sparkles, useVideoTexture, Mask, useMask } from '@react-three/drei';
import * as THREE from 'three';

const PortalGate = ({ videoPath }: { videoPath: string }) => {
  const texture = useVideoTexture(videoPath, { muted: false, loop: true });
  
  // 🪄 TẠO BỘ LỌC MA THUẬT SỐ 1
  const stencil = useMask(1); 

  return (
    <group>
      {/* 1. KHUNG CỬA VẬT LÝ (Viền cửa) */}
      <mesh position={[0, 1.25, 0]}>
        <boxGeometry args={[1.6, 2.6, 0.1]} />
        <meshStandardMaterial color="#333" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* 2. MẶT NẠ TÀNG HÌNH (Căng vừa khít lọt lòng khung cửa) */}
      {/* Nó giống như một tấm màng mỏng. Bất cứ thứ gì nằm sau nó có chung "stencil" mới được hiện ra */}
      <Mask id={1} position={[0, 1.25, 0.01]}>
        <planeGeometry args={[1.5, 2.5]} />
      </Mask>

      {/* 3. MÀN HÌNH KHỔNG LỒ SAU CỬA */}
      {/* Bây giờ nó bị tàng hình trong phòng khách của bạn. Nó chỉ hiện ra khi bạn nhìn xuyên qua Cánh Cửa! */}
      <mesh position={[0, 1.5, -3]}> 
        <planeGeometry args={[4.8, 2.7]} /> 
        {/* Truyền phép thuật stencil vào Material */}
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} {...stencil} />
      </mesh>

      {/* Bức tường tối phía sau cũng áp dụng phép thuật tàng hình */}
      <mesh position={[0, 1.5, -3.1]}>
        <planeGeometry args={[20, 10]} />
        <meshBasicMaterial color="#000000" {...stencil} />
      </mesh>
    </group>
  );
};

// 🎯 COMPONENT 2: VÒNG TRÒN ĐẶT CỬA (Reticle)
const Reticle = ({ onPlace }: { onPlace: (pos: THREE.Vector3) => void }) => {
  const reticleRef = useRef<THREE.Group>(null);

  useHitTest((hitMatrix) => {
    if (hitMatrix && reticleRef.current) {
      reticleRef.current.visible = true;
      reticleRef.current.matrix.copy(hitMatrix);
    }
  });

  useXREvent('select', () => {
    if (reticleRef.current?.visible) {
      const position = new THREE.Vector3().setFromMatrixPosition(reticleRef.current.matrix);
      onPlace(position);
    }
  });

  return (
    <group ref={reticleRef} matrixAutoUpdate={false} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.25, 32]} />
        <meshBasicMaterial color="#ff00ff" />
      </mesh>
    </group>
  );
};

// 🚀 COMPONENT CHÍNH: DEMO PORTAL
const ARPortalPage: React.FC = () => {
  const [portalPos, setPortalPos] = useState<THREE.Vector3 | null>(null);

  return (
    // Đã thay đổi: Dùng bg-transparent để không che mất Camera
    <div className="w-screen h-screen relative bg-transparent">
      
      {/* UI Hướng dẫn */}
      <div className="absolute top-10 w-full text-center z-[100] pointer-events-none">
        <h1 className="text-white text-xl font-bold drop-shadow-lg uppercase tracking-tighter">
          {!portalPos ? "Chạm để đặt Cánh cửa Doraemon" : "Hãy bước xuyên qua cánh cửa!"}
        </h1>
      </div>

      <ARButton 
        sessionInit={{ 
          requiredFeatures: ['hit-test'],
          optionalFeatures: ['dom-overlay'],
          domOverlay: { root: document.body }
        }} 
      />

      {/* Đã thay đổi: gl={{ alpha: true }} giúp Canvas hoàn toàn trong suốt */}
      <Canvas gl={{ alpha: true }}>
        <XR>
          <ambientLight intensity={1} />
          <pointLight position={[10, 10, 10]} intensity={2} />

          {!portalPos ? (
            <Reticle onPlace={(pos) => setPortalPos(pos)} />
          ) : (
            <group position={portalPos}>
              {/* Đã thay đổi: Bắt buộc bọc Suspense để đợi Video tải xong */}
              <Suspense fallback={null}>
                {/* Hãy đảm bảo file "ho.mp4" nằm sẵn trong thư mục public */}
                <PortalGate videoPath="/ho.mp4" />
              </Suspense>
            </group>
          )}
        </XR>
      </Canvas>
    </div>
  );
};

export default ARPortalPage;