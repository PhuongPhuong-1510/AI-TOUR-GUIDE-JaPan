import { useRef, useCallback } from 'react';
import { clamp } from '../utils/math';

export function useAudioLipSync() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startAudio = useCallback(async () => {
    try {
      // Xin quyền sử dụng Micro
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Khởi tạo Web Audio API
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      // Tạo AnalyserNode để phân tích tần số
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.4; // Làm mượt sóng âm để mồm không bị giật cục
      analyserRef.current = analyser;

      // Kết nối Micro vào Analyser
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      return true;
    } catch (err) {
      console.error('Lỗi khởi tạo Audio Lip-sync:', err);
      return false;
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    analyserRef.current = null;
    sourceRef.current = null;
    streamRef.current = null;
  }, []);

  // Hàm này sẽ được gọi liên tục mỗi frame để lấy âm lượng (volume)
  const getVolume = useCallback((): number => {
    if (!analyserRef.current) return 0;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    let sum = 0;
    // Bỏ qua các dải tần số quá thấp (tiếng ồn nền)
    for (let i = 2; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    
    const average = sum / (dataArray.length - 2);
    
    // Chia cho 40 để khuếch đại âm thanh (bạn có thể chỉnh số này nếu nói nhỏ)
    return clamp(average / 40, 0, 1);
  }, []);

  return { startAudio, stopAudio, getVolume };
}