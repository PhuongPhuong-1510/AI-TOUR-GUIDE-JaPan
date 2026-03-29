// src/components/chat/hooks/useVtuberStream.ts
import { useRef, useCallback } from 'react';

/**
 * Hook này nhận canvas của Live2D (PixiJS) và capture thành MediaStream
 * để thay thế webcam track trong WebRTC peer connection.
 *
 * Luồng:
 *  canvas.captureStream(30fps) → vtuberStreamRef
 *  → replaceTrack() trên RTCRtpSender của pc
 */
export function useVtuberStream() {
  const vtuberStreamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  /**
   * Bắt đầu capture canvas Live2D thành stream 30fps
   * Gọi khi canvas đã sẵn sàng (onCanvasReady callback từ VtuberCanvas)
   */
  const startCapture = useCallback((canvas: HTMLCanvasElement): MediaStream | null => {
    try {
      // captureStream là Web API chuẩn, PixiJS canvas hỗ trợ
      const stream = (canvas as any).captureStream(30) as MediaStream;
      vtuberStreamRef.current = stream;
      canvasRef.current = canvas;
      return stream;
    } catch (e) {
      console.error('❌ Không thể capture canvas stream:', e);
      return null;
    }
  }, []);

  /**
   * Thay video track trong RTCPeerConnection bằng track từ canvas VTuber
   * Gọi sau khi đã có pc và canvas stream
   */
  const replaceVideoTrack = useCallback(
    async (pc: RTCPeerConnection): Promise<boolean> => {
      const stream = vtuberStreamRef.current;
      if (!stream) {
        console.warn('⚠️ Chưa có vtuber stream để replace');
        return false;
      }

      const vtuberVideoTrack = stream.getVideoTracks()[0];
      if (!vtuberVideoTrack) {
        console.warn('⚠️ Canvas stream không có video track');
        return false;
      }

      try {
        const senders = pc.getSenders();
        const videoSender = senders.find(s => s.track?.kind === 'video');

        if (videoSender) {
          await videoSender.replaceTrack(vtuberVideoTrack);
          console.log('✅ Đã replace video track bằng VTuber canvas');
          return true;
        } else {
          console.warn('⚠️ Không tìm thấy video sender trong pc');
          return false;
        }
      } catch (e) {
        console.error('❌ replaceTrack thất bại:', e);
        return false;
      }
    },
    []
  );

  /**
   * Khôi phục về webcam thật
   * Gọi khi user muốn quay lại mặt thật giữa call
   */
  const restoreWebcamTrack = useCallback(
    async (pc: RTCPeerConnection, webcamStream: MediaStream): Promise<boolean> => {
      const webcamVideoTrack = webcamStream.getVideoTracks()[0];
      if (!webcamVideoTrack) return false;

      try {
        const senders = pc.getSenders();
        const videoSender = senders.find(s => s.track?.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(webcamVideoTrack);
          console.log('✅ Đã khôi phục webcam thật');
          return true;
        }
        return false;
      } catch (e) {
        console.error('❌ restoreWebcamTrack thất bại:', e);
        return false;
      }
    },
    []
  );

  const stopCapture = useCallback(() => {
    if (vtuberStreamRef.current) {
      vtuberStreamRef.current.getTracks().forEach(t => t.stop());
      vtuberStreamRef.current = null;
    }
    canvasRef.current = null;
  }, []);

  return {
    startCapture,
    replaceVideoTrack,
    restoreWebcamTrack,
    stopCapture,
    vtuberStreamRef,
  };
}
