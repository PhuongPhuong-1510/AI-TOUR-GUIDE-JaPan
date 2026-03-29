import React from 'react';

type CameraPanelProps = {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isCameraOn: boolean;
  isAiReady: boolean;
  onStartCamera: () => void | Promise<void>;
  onStopCamera: () => void;
  btnStyle: React.CSSProperties;
  panelStyle: React.CSSProperties;
};

export default function CameraPanel({
  videoRef,
  isCameraOn,
  isAiReady,
  onStartCamera,
  onStopCamera,
  btnStyle,
  panelStyle
}: CameraPanelProps) {
  return (
    <div style={{ ...panelStyle, border: '2px solid #4CAF50' }}>
      <h3 style={{ marginBottom: '10px' }}>📸 Face Tracking AI</h3>

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: '100%',
          borderRadius: '8px',
          transform: 'scaleX(-1)',
          display: isCameraOn ? 'block' : 'none',
          marginBottom: '10px'
        }}
      />

      {!isCameraOn ? (
        <button
          onClick={() => {
            void onStartCamera();
          }}
          disabled={!isAiReady}
          style={{
            ...btnStyle,
            width: '100%',
            background: isAiReady ? '#4CAF50' : '#555'
          }}
        >
          {isAiReady ? 'Bật Camera' : 'Đang đợi AI...'}
        </button>
      ) : (
        <button
          onClick={onStopCamera}
          style={{
            ...btnStyle,
            width: '100%',
            background: '#f44336'
          }}
        >
          Tắt Camera
        </button>
      )}
    </div>
  );
}