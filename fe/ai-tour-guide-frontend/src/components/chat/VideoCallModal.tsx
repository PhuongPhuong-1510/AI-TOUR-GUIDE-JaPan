// src/components/chat/VideoCallModal.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { db } from '../../firebase';
import {
  doc, setDoc, onSnapshot, updateDoc, addDoc,
  collection, getDoc, DocumentData, Unsubscribe,
} from 'firebase/firestore';
import { Phone, Mic, MicOff, Video, VideoOff, User, Sparkles, ChevronLeft } from 'lucide-react';
import { MODEL_REGISTRY } from '../vtuber/config/modelRegistry';
import { ModelConfig } from '../vtuber/types/vtuber.types';
import VtuberCallOverlay from './VtuberCallOverlay';
import { useVtuberStream } from './hooks/useVtuberStream';

// ─── WebRTC config ───────────────────────────────────────────────────────────
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
  ],
};

// ─── Types ───────────────────────────────────────────────────────────────────
type CallMode = 'selecting' | 'real' | 'vtuber'; // 3 màn hình

type Props = {
  isCaller: boolean;
  callId?: string | null;
  setCallId: (id: string | null) => void;
  onClose: (status?: string) => void;
};

// ─── Pre-call Selection Screen ────────────────────────────────────────────────
function ModeSelectionScreen({
  models,
  onSelectReal,
  onSelectVtuber,
}: {
  models: ModelConfig[];
  onSelectReal: () => void;
  onSelectVtuber: (model: ModelConfig) => void;
}) {
  const [hoveredModel, setHoveredModel] = useState<string | null>(null);

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'linear-gradient(135deg, #0f0c29 0%, #1a1a2e 50%, #16213e 100%)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Segoe UI', sans-serif",
    }}>
      {/* Hình nền bokeh */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {[...Array(6)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            width: `${120 + i * 40}px`, height: `${120 + i * 40}px`,
            borderRadius: '50%',
            background: i % 2 === 0
              ? 'radial-gradient(circle, rgba(255,158,170,0.12) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(147,112,219,0.10) 0%, transparent 70%)',
            top: `${10 + i * 15}%`, left: `${5 + i * 16}%`,
            animation: `floatBokeh ${6 + i}s ease-in-out infinite alternate`,
          }} />
        ))}
      </div>

      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', width: '100%', maxWidth: 700, padding: '0 24px' }}>
        {/* Title */}
        <div style={{ marginBottom: 8 }}>
          <span style={{
            display: 'inline-block',
            background: 'linear-gradient(90deg, #FF9EAA, #c084fc)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            fontSize: 13, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase',
            marginBottom: 12,
          }}>
            Trước khi vào cuộc gọi
          </span>
        </div>
        <h2 style={{ color: 'white', fontSize: 28, fontWeight: 800, margin: '0 0 6px' }}>
          Bạn muốn xuất hiện như thế nào?
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 14, marginBottom: 40 }}>
          Chọn mặt thật hoặc một nhân vật VTuber yêu thích
        </p>

        {/* 2 options row */}
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center', flexWrap: 'wrap' }}>

          {/* --- Mặt thật --- */}
          <button
            onClick={onSelectReal}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1.5px solid rgba(255,255,255,0.15)',
              borderRadius: 20, padding: '28px 36px',
              cursor: 'pointer', transition: 'all 0.25s',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
              minWidth: 160,
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.12)';
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.35)';
              (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)';
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.15)';
              (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
            }}
          >
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'rgba(255,255,255,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <User size={30} color="white" />
            </div>
            <div>
              <div style={{ color: 'white', fontWeight: 700, fontSize: 15 }}>Mặt thật</div>
              <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12, marginTop: 3 }}>Dùng webcam</div>
            </div>
          </button>

          {/* Divider */}
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            color: 'rgba(255,255,255,0.25)', fontSize: 12, fontWeight: 600,
            gap: 8,
          }}>
            <div style={{ width: 1, height: 40, background: 'rgba(255,255,255,0.1)' }} />
            hoặc
            <div style={{ width: 1, height: 40, background: 'rgba(255,255,255,0.1)' }} />
          </div>

          {/* --- Nhân vật --- */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center',
            }}>
              <Sparkles size={14} color="#FF9EAA" />
              <span style={{ color: '#FF9EAA', fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>
                CHỌN NHÂN VẬT VTUBER
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 420 }}>
              {models.map(model => (
                <button
                  key={model.path}
                  onClick={() => onSelectVtuber(model)}
                  onMouseEnter={() => setHoveredModel(model.path)}
                  onMouseLeave={() => setHoveredModel(null)}
                  style={{
                    background: hoveredModel === model.path
                      ? 'linear-gradient(135deg, rgba(255,158,170,0.25), rgba(147,112,219,0.20))'
                      : 'rgba(255,158,170,0.08)',
                    border: hoveredModel === model.path
                      ? '1.5px solid rgba(255,158,170,0.7)'
                      : '1.5px solid rgba(255,158,170,0.2)',
                    borderRadius: 14,
                    padding: '10px 18px',
                    cursor: 'pointer',
                    color: hoveredModel === model.path ? '#FF9EAA' : 'rgba(255,255,255,0.65)',
                    fontWeight: 600, fontSize: 13,
                    transition: 'all 0.18s',
                    transform: hoveredModel === model.path ? 'translateY(-2px)' : 'translateY(0)',
                    display: 'flex', alignItems: 'center', gap: 7,
                  }}
                >
                  <span style={{ fontSize: 16 }}>🎭</span>
                  {model.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Skip hint */}
        <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: 12, marginTop: 36 }}>
          Bạn có thể đổi nhân vật trong lúc gọi
        </p>
      </div>

      <style>{`
        @keyframes floatBokeh {
          from { transform: translate(0, 0) scale(1); }
          to { transform: translate(20px, -20px) scale(1.1); }
        }
      `}</style>
    </div>
  );
}

// ─── Main VideoCallModal ──────────────────────────────────────────────────────
export default function VideoCallModal({ isCaller, callId, setCallId, onClose }: Props) {
  const [callMode, setCallMode] = useState<CallMode>('selecting');
  const [selectedVtuberModel, setSelectedVtuberModel] = useState<ModelConfig | null>(null);
  const [status, setStatus] = useState('Đang kết nối...');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);   // webcam thật
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const remoteIceQueueRef = useRef<RTCIceCandidateInit[]>([]);
  const unsubRefs = useRef<Unsubscribe[]>([]);
  const answeredRef = useRef(false);
  const createdRef = useRef(false);
  const mountedRef = useRef(true);

  const { replaceVideoTrack, vtuberStreamRef } = useVtuberStream();

  // ─── Tạo peer connection ───────────────────────────────────────────────────
  const createPeerConnection = () => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
      setStatus('Đã kết nối');
    };

    return pc;
  };

  const safeAddIce = async (candidateInit: RTCIceCandidateInit) => {
    if (!pcRef.current) return;
    if (pcRef.current.remoteDescription?.type) {
      try { await pcRef.current.addIceCandidate(new RTCIceCandidate(candidateInit)); } catch { }
    } else {
      remoteIceQueueRef.current.push(candidateInit);
    }
  };

  const flushRemoteIceQueue = async () => {
    if (!pcRef.current) return;
    const q = remoteIceQueueRef.current.splice(0);
    for (const c of q) {
      try { await pcRef.current.addIceCandidate(new RTCIceCandidate(c)); } catch { }
    }
  };

  const handleRemoteHangup = () => {
    setStatus('Cuộc gọi đã kết thúc');
    setTimeout(() => onClose(answeredRef.current ? 'ended' : 'missed'), 0);
  };

  // ─── Khởi tạo webcam + WebRTC sau khi user chọn mode ─────────────────────
  const startCall = useCallback(async (mode: 'real' | 'vtuber') => {
    setCallMode(mode);

    pcRef.current = createPeerConnection();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (!mountedRef.current) { stream.getTracks().forEach(t => t.stop()); return; }

      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // Thêm tất cả track webcam vào pc (video sẽ bị replace bởi canvas nếu vtuber mode)
      stream.getTracks().forEach(t => pcRef.current?.addTrack(t, stream));

      if (isCaller) {
        await createCallSignaling();
        // Hẹn giờ 20s nếu không ai nghe
        setTimeout(() => {
          if (!answeredRef.current && mountedRef.current) {
            setStatus('Không có người trả lời');
            setTimeout(() => { if (mountedRef.current) onClose('missed'); }, 2000);
          }
        }, 20000);
      } else if (callId) {
        await answerCallSignaling(callId);
      }
    } catch (e) {
      console.error('getUserMedia error:', e);
      if (mountedRef.current) setStatus('Không tìm thấy Camera/Mic');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCaller, callId]);

  // ─── Signaling: Caller ────────────────────────────────────────────────────
  const createCallSignaling = async () => {
    if (!pcRef.current || createdRef.current) return;
    createdRef.current = true;

    setStatus('Đang tạo lời mời...');
    const callDocRef = doc(collection(db, 'calls'));
    const offerCandRef = collection(callDocRef, 'offerCandidates');
    const answerCandRef = collection(callDocRef, 'answerCandidates');

    setCallId(callDocRef.id);

    pcRef.current.onicecandidate = (e) => {
      if (e.candidate) addDoc(offerCandRef, e.candidate.toJSON()).catch(() => { });
    };

    const offer = await pcRef.current.createOffer();
    await pcRef.current.setLocalDescription(offer);
    await setDoc(callDocRef, { offer: { type: offer.type, sdp: offer.sdp }, createdAt: Date.now() });

    const unsubAnswer = onSnapshot(callDocRef, (snap) => {
      if (!snap.exists()) { handleRemoteHangup(); return; }
      const data = snap.data() as DocumentData;
      if (data.answer && pcRef.current && !pcRef.current.remoteDescription) {
        answeredRef.current = true;
        pcRef.current.setRemoteDescription(new RTCSessionDescription(data.answer))
          .then(() => flushRemoteIceQueue())
          .catch(console.error);
        setStatus('Người dùng đã trả lời');
      }
    });
    unsubRefs.current.push(unsubAnswer);

    const unsubAnswerCand = onSnapshot(answerCandRef, (snap) => {
      snap.docChanges().forEach(change => {
        if (change.type === 'added') safeAddIce(change.doc.data() as RTCIceCandidateInit);
      });
    });
    unsubRefs.current.push(unsubAnswerCand);
    setStatus('Đang chờ người nhận...');
  };

  // ─── Signaling: Callee ────────────────────────────────────────────────────
  const answerCallSignaling = async (id: string) => {
    if (!pcRef.current || answeredRef.current) return;
    answeredRef.current = true;

    const callDocRef = doc(db, 'calls', id);
    const answerCandRef = collection(callDocRef, 'answerCandidates');
    const offerCandRef = collection(callDocRef, 'offerCandidates');

    setStatus('Đang tham gia...');

    const snap = await getDoc(callDocRef);
    const data = snap.data() as DocumentData | undefined;
    if (!data?.offer) { setStatus('Cuộc gọi đã kết thúc'); setTimeout(onClose, 2000); return; }

    const unsubDoc = onSnapshot(callDocRef, s => { if (!s.exists()) handleRemoteHangup(); });
    unsubRefs.current.push(unsubDoc);

    await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.offer));
    await flushRemoteIceQueue();

    const answer = await pcRef.current.createAnswer();

    pcRef.current.onicecandidate = (e) => {
      if (e.candidate) addDoc(answerCandRef, e.candidate.toJSON()).catch(() => { });
    };

    await pcRef.current.setLocalDescription(answer);
    await updateDoc(callDocRef, { answer: { type: answer.type, sdp: answer.sdp }, answeredAt: Date.now() });

    const unsubOfferCand = onSnapshot(offerCandRef, (snap) => {
      snap.docChanges().forEach(change => {
        if (change.type === 'added') safeAddIce(change.doc.data() as RTCIceCandidateInit);
      });
    });
    unsubRefs.current.push(unsubOfferCand);
    setStatus('Đã trả lời cuộc gọi');
  };

  // ─── Cleanup ───────────────────────────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      unsubRefs.current.forEach(u => u());
      unsubRefs.current = [];
      pcRef.current?.close();
      pcRef.current = null;
      localStreamRef.current?.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
      answeredRef.current = false;
      createdRef.current = false;
      remoteIceQueueRef.current = [];
    };
  }, []);

  // ─── Đổi nhân vật giữa call ───────────────────────────────────────────────
  const handleSwitchModel = (model: ModelConfig) => {
    setSelectedVtuberModel(model);
  };

  // ─── VTuber canvas ready → replace track ──────────────────────────────────
  const handleVtuberCanvasReady = useCallback(async (canvas: HTMLCanvasElement) => {
    // Capture canvas stream
    try {
      const stream = (canvas as any).captureStream(30) as MediaStream;
      vtuberStreamRef.current = stream;

      // Thử replace ngay nếu pc đã có
      if (pcRef.current) {
        await replaceVideoTrack(pcRef.current);
      }
    } catch (e) {
      console.error('captureStream error:', e);
    }
  }, [pcRef, replaceVideoTrack, vtuberStreamRef]);

  // Khi pc sẵn sàng nhưng canvas đã load trước → replace
  useEffect(() => {
    if (!pcRef.current || !vtuberStreamRef.current) return;
    if (callMode === 'vtuber') {
      replaceVideoTrack(pcRef.current);
    }
  }, [callMode, replaceVideoTrack, vtuberStreamRef]);

  // ─── Controls ─────────────────────────────────────────────────────────────
  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const newMuted = !isMuted;
    stream.getAudioTracks().forEach(t => { t.enabled = !newMuted; });
    pcRef.current?.getSenders().forEach(s => {
      if (s.track?.kind === 'audio') s.track.enabled = !newMuted;
    });
    setIsMuted(newMuted);
  };

  const toggleVideo = () => {
    if (callMode === 'vtuber') return; // Không toggle khi đang dùng VTuber
    const stream = localStreamRef.current;
    if (!stream) return;
    const newOff = !isVideoOff;
    stream.getVideoTracks().forEach(t => { t.enabled = !newOff; });
    pcRef.current?.getSenders().forEach(s => {
      if (s.track?.kind === 'video') s.track.enabled = !newOff;
    });
    setIsVideoOff(newOff);
  };

  const handleHangUp = () => {
    try {
      unsubRefs.current.forEach(u => u());
      pcRef.current?.close();
    } catch { }
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    onClose(answeredRef.current ? 'ended' : 'missed');
  };

  // ─── Render: Selection Screen ─────────────────────────────────────────────
  if (callMode === 'selecting') {
    return (
      <ModeSelectionScreen
        models={MODEL_REGISTRY}
        onSelectReal={() => startCall('real')}
        onSelectVtuber={(model) => {
          setSelectedVtuberModel(model);
          startCall('vtuber');
        }}
      />
    );
  }

  // ─── Render: Call Screen ──────────────────────────────────────────────────
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: '#0a0a14',
      display: 'flex', flexDirection: 'column',
      fontFamily: "'Segoe UI', sans-serif",
    }}>

      {/* ── Remote video (full screen) ── */}
      <div style={{ flex: 1, position: 'relative' }}>
        <video
          ref={remoteVideoRef}
          autoPlay playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />

        {/* Status badge */}
        <div style={{
          position: 'absolute', top: 20, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(12px)',
          borderRadius: 24, padding: '6px 18px',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: status === 'Đã kết nối' ? '#4ade80' : '#f59e0b',
            boxShadow: status === 'Đã kết nối' ? '0 0 8px #4ade80' : 'none',
          }} />
          <span style={{ color: 'white', fontSize: 13, fontWeight: 600 }}>{status}</span>
        </div>

        {/* ── Local preview (bottom-right) ── */}
        <div style={{
          position: 'absolute', top: 20, right: 20,
          width: 140, borderRadius: 16,
          overflow: 'hidden',
          border: '2px solid rgba(255,255,255,0.15)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          background: '#111',
          aspectRatio: '3/4',
        }}>
          {callMode === 'vtuber' && selectedVtuberModel ? (
            // VTuber canvas local preview
            <VtuberCallOverlay
              selectedModel={selectedVtuberModel}
              webcamStream={localStreamRef.current}
              peerConnection={pcRef.current}
              onCanvasReady={handleVtuberCanvasReady}
              width={140}
              height={187}
            />
          ) : (
            // Webcam thật
            <>
              <video
                ref={localVideoRef}
                autoPlay playsInline muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              {isVideoOff && (
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'rgba(0,0,0,0.85)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white',
                }}>
                  <VideoOff size={28} />
                </div>
              )}
            </>
          )}

          {/* Label */}
          <div style={{
            position: 'absolute', bottom: 6, left: 0, right: 0,
            textAlign: 'center',
            color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: 600,
          }}>
            {callMode === 'vtuber' ? selectedVtuberModel?.name : 'Bạn'}
          </div>
        </div>

        {/* ── Model switcher (nếu đang ở vtuber mode) ── */}
        {callMode === 'vtuber' && (
          <div style={{
            position: 'absolute', top: 20, left: 20,
            display: 'flex', flexDirection: 'column', gap: 6,
          }}>
            {MODEL_REGISTRY.map(model => (
              <button
                key={model.path}
                onClick={() => handleSwitchModel(model)}
                style={{
                  background: selectedVtuberModel?.path === model.path
                    ? 'rgba(255,158,170,0.3)' : 'rgba(0,0,0,0.4)',
                  border: selectedVtuberModel?.path === model.path
                    ? '1.5px solid #FF9EAA' : '1.5px solid rgba(255,255,255,0.1)',
                  borderRadius: 10, padding: '5px 12px',
                  color: selectedVtuberModel?.path === model.path ? '#FF9EAA' : 'rgba(255,255,255,0.55)',
                  fontSize: 11, fontWeight: 700,
                  cursor: 'pointer', backdropFilter: 'blur(8px)',
                  transition: 'all 0.2s',
                }}
              >
                🎭 {model.name}
              </button>
            ))}

            {/* Quay về mặt thật */}
            <button
              onClick={() => {
                setCallMode('real');
                // Restore webcam track
                if (pcRef.current && localStreamRef.current) {
                  const webcamTrack = localStreamRef.current.getVideoTracks()[0];
                  const sender = pcRef.current.getSenders().find(s => s.track?.kind === 'video');
                  if (sender && webcamTrack) sender.replaceTrack(webcamTrack);
                }
              }}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1.5px solid rgba(255,255,255,0.1)',
                borderRadius: 10, padding: '5px 12px',
                color: 'rgba(255,255,255,0.4)',
                fontSize: 11, fontWeight: 700,
                cursor: 'pointer', backdropFilter: 'blur(8px)',
                marginTop: 4,
              }}
            >
              👤 Mặt thật
            </button>
          </div>
        )}
      </div>

      {/* ── Control bar ── */}
      <div style={{
        position: 'absolute', bottom: 36, left: '50%', transform: 'translateX(-50%)',
        display: 'flex', alignItems: 'center', gap: 12,
        background: 'rgba(10,10,20,0.85)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 60, padding: '10px 24px',
        boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
      }}>
        {/* Mic */}
        <ControlBtn onClick={toggleMute} active={isMuted} icon={isMuted ? <MicOff size={20} /> : <Mic size={20} />} />

        {/* Camera (disabled in vtuber mode) */}
        <ControlBtn
          onClick={toggleVideo}
          active={isVideoOff || callMode === 'vtuber'}
          icon={isVideoOff || callMode === 'vtuber' ? <VideoOff size={20} /> : <Video size={20} />}
          title={callMode === 'vtuber' ? 'Camera thay bằng VTuber' : ''}
        />

        <div style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.1)', margin: '0 4px' }} />

        {/* Hang up */}
        <button
          onClick={handleHangUp}
          style={{
            width: 52, height: 52,
            borderRadius: '50%',
            background: '#FF3B30',
            border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', transition: 'transform 0.15s, background 0.15s',
            boxShadow: '0 4px 16px rgba(255,59,48,0.45)',
          }}
          onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.1)')}
          onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
        >
          <Phone size={22} fill="currentColor" style={{ transform: 'rotate(135deg)' }} />
        </button>
      </div>
    </div>
  );
}

// ─── ControlBtn helper ────────────────────────────────────────────────────────
function ControlBtn({ onClick, active, icon, title }: {
  onClick: () => void;
  active: boolean;
  icon: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 46, height: 46, borderRadius: '50%',
        border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: active ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.1)',
        color: active ? '#0a0a14' : 'white',
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => {
        if (!active) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.18)';
      }}
      onMouseLeave={e => {
        if (!active) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.1)';
      }}
    >
      {icon}
    </button>
  );
}
