// src/pages/ChatPage.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Phone, Video, MoreVertical,
  Mic, Send, Smile, Paperclip, PhoneOff, ArrowLeft, CheckCheck, PhoneIncoming, RefreshCw
} from 'lucide-react';

import {
  collection, query, where, orderBy, onSnapshot, limit, startAfter,
  addDoc, serverTimestamp, doc, updateDoc, getDoc, deleteDoc, getDocs
} from 'firebase/firestore';

import { useLocation } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import VideoCallModal from '../components/chat/VideoCallModal';
import { sendSocialMessage } from '../services/chatService';

// --- COMPONENTS PHỤ TRỢ ---
const SakuraBackground = () => (
  <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 bg-gradient-to-b from-[#FFF0F5] via-[#FFF5F7] to-[#FFE4E1]">
    {[...Array(8)].map((_, i) => (
      <div
        key={i}
        className="absolute animate-float opacity-30"
        style={{
          top: `${Math.random() * 100}%`,
          left: `${Math.random() * 100}%`,
          animationDuration: `${10 + Math.random() * 20}s`
        }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="#FFB7C5">
          <path d="M12 2C12 2 14 6 17 7C20 8 22 12 22 12C22 12 18 13 16 16C14 19 12 22 12 22C12 22 10 19 8 16C6 13 2 12 2 12C2 12 4 8 7 7C10 6 12 2 12 2Z" />
        </svg>
      </div>
    ))}
  </div>
);

const IncomingCallToast = ({
  callerName,
  callerAvatar,
  onAccept,
  onReject
}: {
  callerName: string,
  callerAvatar: string,
  onAccept: () => void,
  onReject: () => void
}) => (
  <div className="flex items-center w-full max-w-md bg-white/90 backdrop-blur-md shadow-2xl rounded-2xl border border-pink-100 p-4 animate-in slide-in-from-top-10 fade-in duration-300">
    <div className="relative">
      <img
        src={callerAvatar || "https://i.pravatar.cc/150"}
        alt="Caller"
        className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-md"
      />
      <div className="absolute inset-0 rounded-full border-2 border-green-400 animate-ping opacity-75"></div>
    </div>

    <div className="flex-1 ml-4 mr-4">
      <h4 className="text-gray-800 font-bold text-base">{callerName}</h4>
      <p className="text-pink-500 text-xs font-medium flex items-center gap-1">
        <Video size={12} className="animate-pulse" /> Đang gọi video...
      </p>
    </div>

    <div className="flex gap-2">
      <button
        onClick={onReject}
        className="p-3 bg-red-100 text-red-500 rounded-full hover:bg-red-500 hover:text-white transition-all duration-200"
      >
        <PhoneOff size={20} />
      </button>
      <button
        onClick={onAccept}
        className="p-3 bg-green-500 text-white rounded-full hover:bg-green-600 shadow-lg shadow-green-200 hover:scale-110 transition-all duration-200"
      >
        <Video size={20} />
      </button>
    </div>
  </div>
);

const ConversationItem = ({ chatData, currentUserId, isActive, onClick }: any) => {
  const [otherUser, setOtherUser] = useState<any>(null);
  const otherUserId = chatData.participants.find((uid: string) => uid !== currentUserId);

  useEffect(() => {
    if (!otherUserId) return;
    const fetchUser = async () => {
      const userSnap = await getDoc(doc(db, 'users', otherUserId));
      if (userSnap.exists()) setOtherUser(userSnap.data());
    };
    fetchUser();
  }, [otherUserId]);

  if (!otherUser) return <div className="p-3"><div className="h-12 w-12 bg-gray-100 rounded-full animate-pulse"></div></div>;

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 p-3 rounded-[20px] cursor-pointer transition-all duration-300 ${isActive ? 'bg-white shadow-md border border-pink-100' : 'hover:bg-white/50 border border-transparent'}`}
    >
      <div className="relative flex-shrink-0">
        <img
          src={otherUser.photoURL || "https://i.pravatar.cc/150"}
          alt="Avt"
          className="w-12 h-12 rounded-full object-cover border border-white shadow-sm"
        />
        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline mb-1">
          <h4 className={`font-bold text-sm truncate ${isActive ? 'text-[#FF9EAA]' : 'text-gray-700'}`}>{otherUser.fullName}</h4>
          <span className="text-[10px] text-gray-400 font-medium ml-2">
            {chatData.lastMessageTime?.seconds
              ? new Date(chatData.lastMessageTime.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : ''
            }
          </span>
        </div>
        <p className={`text-xs truncate ${isActive ? 'text-gray-600 font-medium' : 'text-gray-400'}`}>
          {chatData.lastSenderId === currentUserId ? "Bạn: " : ""}
          {chatData.lastMessage || "Hình ảnh/File..."}
        </p>
      </div>
    </div>
  );
};

const MessageBubble = ({ msg, currentUserId, onJoinCall, userLanguage, activeChatId }: any) => {
  const isMe = msg.senderId === currentUserId;
  const isCall = msg.type === 'call';

  // --- LOGIC CHO VIDEO CALL ---
  const isOldCall = msg.createdAt?.seconds ? (Date.now() - msg.createdAt.seconds * 1000) > 1800000 : false;
  const isEnded = msg.callStatus === 'ended' || isOldCall;
  const isMissed = msg.callStatus === 'missed';
  const isDone = isEnded || isMissed;

  let callIcon = <PhoneIncoming size={18} />;
  let callText = isMe ? "Bạn đã bắt đầu cuộc gọi" : "Cuộc gọi video đến";
  let textColor = "";

  if (isMissed) {
    callIcon = <PhoneOff size={18} />;
    callText = isMe ? "Cuộc gọi không được trả lời" : "Bạn đã bỏ lỡ cuộc gọi";
    textColor = !isMe ? "text-red-500" : "text-gray-100";
  } else if (isEnded) {
    callIcon = <PhoneOff size={18} />;
    callText = "Cuộc gọi đã kết thúc";
  }

  // --- LOGIC CHO DỊCH THUẬT ---
  const [showOriginal, setShowOriginal] = useState(false);
  let displayText = msg.text;
  const hasTranslation = !isMe && msg.translations && msg.translations[userLanguage];

  // ✅ LOG E2E LATENCY (không đổi logic hiển thị)
  useEffect(() => {
    if (!isMe && !isCall && hasTranslation && msg.translateStatus === 'done' && msg.sentAtMs) {
      const e2e = Date.now() - msg.sentAtMs;
      console.log("⏱️ E2E translate latency(ms):", e2e, "messageId:", msg.id);
    }
  }, [msg.translateStatus, msg.sentAtMs, msg.id, isMe, isCall, hasTranslation]);

  if (hasTranslation && !showOriginal && !isCall) {
    displayText = msg.translations[userLanguage];
  }

  const handleRetryTranslate = async () => {
    const msgRef = doc(db, 'chats', activeChatId, 'messages', msg.id);
    await updateDoc(msgRef, { translateStatus: 'pending', translateError: null });

    fetch("http://localhost:5000/api/translate-social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatId: activeChatId,
        messageId: msg.id,
        text: msg.text,
        sourceLang: msg.sourceLang,
        targetLang: msg.targetLang,
        clientMsgId: msg.clientMsgId,
        forceRetry: true
      })
    }).catch(async () => {
      await updateDoc(msgRef, { translateStatus: 'failed', translateError: 'network_retry_failed' });
    });
  };

  return (
    <div className={`flex w-full mb-4 ${isMe ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
      <div className={`max-w-[75%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
        <div className={`px-4 py-3 rounded-[20px] shadow-sm text-[15px] leading-relaxed relative break-words ${isMe ? 'bg-gradient-to-br from-[#FF9EAA] to-[#FFB7C5] text-white rounded-br-none font-medium' : 'bg-white/90 backdrop-blur-sm text-gray-700 rounded-bl-none border border-white'}`}>

          {isCall ? (
            <div className="flex flex-col items-center gap-2">
              <div className={`flex items-center gap-2 font-bold opacity-90 ${textColor}`}>
                {callIcon} {callText}
              </div>
              {!isDone && !isMe && (
                <button
                  onClick={() => onJoinCall(msg.callId)}
                  className="bg-green-500 text-white px-5 py-2 rounded-full text-sm font-bold shadow-md hover:bg-green-600 transition-colors"
                >
                  Bấm để tham gia
                </button>
              )}
            </div>
          ) : (
            <>
              <p>{displayText}</p>

              {!isMe && msg.translateStatus === 'pending' && (
                <span className="text-[10px] text-gray-400 italic block mt-1">✨ AI đang dịch...</span>
              )}

              {!isMe && msg.translateStatus === 'failed' && (
                <button
                  onClick={handleRetryTranslate}
                  className="text-[10px] text-red-500 font-bold mt-1 flex items-center gap-1 hover:underline"
                >
                  <RefreshCw size={10} /> Thử dịch lại {msg.translateError && `(${msg.translateError})`}
                </button>
              )}
            </>
          )}

        </div>

        <div className={`flex items-center mt-1 px-1 w-full ${isMe ? 'justify-end' : 'justify-between'}`}>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-gray-500 font-medium">
              {msg.createdAt?.seconds
                ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '...'
              }
            </span>
            {isMe && <CheckCheck size={12} className="text-[#FF9EAA]" />}
          </div>

          {!isCall && hasTranslation && msg.translateStatus === 'done' && (
            <button
              onClick={() => setShowOriginal(!showOriginal)}
              className="text-[10px] text-[#FF9EAA] hover:underline font-medium ml-3"
            >
              {showOriginal ? "Xem bản dịch" : "Xem nguyên văn"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP ---
export default function ChatPage() {
  const { currentUser, userProfile } = useAuth();
  const location = useLocation();

  const [chats, setChats] = useState<any[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(location.state?.activeChatId || null);
  const [messages, setMessages] = useState<any[]>([]);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [activeChatUser, setActiveChatUser] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- STATE CHO VIDEO CALL ---
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [isCaller, setIsCaller] = useState(false);
  const [callId, setCallId] = useState<string | null>(null);
  const callIdRef = useRef<string | null>(null);
  useEffect(() => { callIdRef.current = callId; }, [callId]);

  // 1. Fetch danh sách hội thoại
  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUser.uid),
      orderBy('lastMessageTime', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setChats(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => unsubscribe();
  }, [currentUser]);

  // 1.5 Lắng nghe cuộc gọi
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const RINGTONE_URL = "https://cdn.pixabay.com/audio/2022/03/15/audio_c8c8a73467.mp3";

  useEffect(() => {
    if (!chats.length || !currentUser) return;

    const latestChat = chats[0];
    const isCallMsg = latestChat.lastMessageType === 'call';
    const isFromOther = latestChat.lastSenderId !== currentUser.uid;

    const isCallDone =
      latestChat.lastMessage === "📞 Cuộc gọi đã kết thúc" ||
      latestChat.lastMessage === "📞 Cuộc gọi nhỡ";

    if (isCallDone) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
      toast.dismiss(latestChat.lastCallId);
      return;
    }

    const createdAt = latestChat.lastMessageTime?.seconds ? latestChat.lastMessageTime.seconds * 1000 : Date.now();
    const isRecent = (Date.now() - createdAt) < 20000;

    if (isCallMsg && isFromOther && isRecent && latestChat.lastCallId) {
      if (audioRef.current && !audioRef.current.paused) return;

      const audio = new Audio(RINGTONE_URL);
      audio.loop = true;
      audioRef.current = audio;
      audio.play().catch(error => console.log("Trình duyệt chặn autoplay:", error));

      const stopRingtone = () => {
        audio.pause();
        audio.currentTime = 0;
        audioRef.current = null;
      };

      const callerId = latestChat.participants.find((uid: string) => uid !== currentUser.uid);
      getDoc(doc(db, 'users', callerId)).then(snap => {
        const callerData = snap.exists() ? snap.data() : null;

        toast.custom(
          (t) => (
            <IncomingCallToast
              callerName={callerData?.fullName || "Người lạ"}
              callerAvatar={callerData?.photoURL}
              onReject={() => {
                stopRingtone();
                toast.dismiss(t.id);
                if (latestChat.lastCallId) {
                  deleteDoc(doc(db, 'calls', latestChat.lastCallId)).catch(console.error);
                }
              }}
              onAccept={() => {
                stopRingtone();
                toast.dismiss(t.id);
                handleJoinCall(latestChat.lastCallId);
              }}
            />
          ),
          { duration: 20000, id: latestChat.lastCallId, position: 'top-center' }
        );
      });

      setTimeout(() => {
        if (audioRef.current === audio) stopRingtone();
      }, 20000);
    }
  }, [chats, currentUser]);

  // 2. Fetch tin nhắn (phân trang)
  useEffect(() => {
    if (!activeChatId) return;

    const messagesRef = collection(db, 'chats', activeChatId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'desc'), limit(20));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedMessages = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(fetchedMessages.reverse());

      if (snapshot.docs.length > 0) {
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      }
      if (snapshot.docs.length < 20) setHasMore(false);

      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });

    const findChatUser = async () => {
      let chatData = chats.find(c => c.id === activeChatId);
      if (!chatData) {
        const chatSnap = await getDoc(doc(db, 'chats', activeChatId));
        if (chatSnap.exists()) chatData = chatSnap.data();
      }
      if (chatData) {
        const otherUserId = chatData.participants.find((uid: string) => uid !== currentUser?.uid);
        if (otherUserId) {
          const userSnap = await getDoc(doc(db, 'users', otherUserId));
          if (userSnap.exists()) setActiveChatUser(userSnap.data());
        }
      }
    };

    findChatUser();

    return () => {
      unsubscribe();
      setHasMore(true);
      setLastVisible(null);
    };
  }, [activeChatId, chats, currentUser, location.state]);

  const loadMoreMessages = async () => {
    if (!hasMore || loadingMore || !lastVisible || !activeChatId) return;

    setLoadingMore(true);
    const messagesRef = collection(db, 'chats', activeChatId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'desc'), startAfter(lastVisible), limit(20));

    try {
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const olderMessages = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setMessages(prev => [...olderMessages.reverse(), ...prev]);
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
        if (snapshot.docs.length < 20) setHasMore(false);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error("Lỗi tải thêm tin nhắn:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleScroll = (e: any) => {
    if (e.target.scrollTop === 0 && hasMore && !loadingMore) {
      loadMoreMessages();
    }
  };

  // 3. Gửi tin nhắn thường
  const handleSend = async () => {
    console.log("✅ handleSend fired", { inputValue, activeChatId, userProfile, activeChatUser });
    if (!inputValue.trim() || !activeChatId || !userProfile) return;

    const textToSend = inputValue;
    setInputValue("");

    try {
      const receiverLang = activeChatUser?.language || 'ja';
      await sendSocialMessage(activeChatId, userProfile, textToSend, receiverLang);
    } catch (error) {
      console.error("Lỗi gửi tin nhắn:", error);
      toast.error("Gửi tin nhắn thất bại!");
    }
  };

  const handleHangUp = async (status = 'ended') => {
    const idToDelete = callIdRef.current;
    setIsCallModalOpen(false);
    setIsCaller(false);
    setCallId(null);

    if (idToDelete) {
      try {
        await deleteDoc(doc(db, 'calls', idToDelete));

        if (activeChatId) {
          const q = query(collection(db, 'chats', activeChatId, 'messages'), where('callId', '==', idToDelete));
          const snap = await getDocs(q);

          let finalMessageText = "📞 Cuộc gọi đã kết thúc";
          if (status === 'missed') finalMessageText = "📞 Cuộc gọi nhỡ";

          snap.forEach((d: any) => {
            updateDoc(doc(db, 'chats', activeChatId, 'messages', d.id), {
              callStatus: status,
              text: finalMessageText
            });
          });

          updateDoc(doc(db, 'chats', activeChatId), {
            lastMessage: finalMessageText
          });
        }
      } catch (error) {
        console.error("❌ [DEBUG] Lỗi khi xóa document:", error);
      }
    }
  };

  const handleSendCallMessage = async (newCallId: string) => {
    if (!activeChatId || !currentUser) return;
    try {
      await addDoc(collection(db, 'chats', activeChatId, 'messages'), {
        text: "📞 Cuộc gọi video",
        senderId: currentUser.uid,
        createdAt: serverTimestamp(),
        type: 'call',
        callId: newCallId,
        callStatus: 'ongoing'
      });

      await updateDoc(doc(db, 'chats', activeChatId), {
        lastMessage: "📞 Cuộc gọi video",
        lastMessageTime: serverTimestamp(),
        lastMessageType: 'call',
        lastSenderId: currentUser.uid,
        lastCallId: newCallId
      });
    } catch (error) {
      console.error("Lỗi gửi call msg:", error);
    }
  };

  const handleStartVideoCall = () => {
    setIsCaller(true);
    setIsCallModalOpen(true);
  };

  const handleJoinCall = async (idToJoin: string) => {
    const callDoc = await getDoc(doc(db, 'calls', idToJoin));
    if (!callDoc.exists()) {
      toast.error('Cuộc gọi đã kết thúc!');
      return;
    }
    setIsCaller(false);
    setCallId(idToJoin);
    setIsCallModalOpen(true);
  };

  return (
    <div className="relative h-screen w-full flex items-center justify-center font-sans overflow-hidden bg-[#FFF0F5]/50">
      <SakuraBackground />
      <Toaster />

      {isCallModalOpen && (
        <VideoCallModal
          isCaller={isCaller}
          callId={callId}
          setCallId={(id: string | null) => {
            setCallId(id);
            if (isCaller && id) handleSendCallMessage(id);
          }}
          onClose={handleHangUp}
        />
      )}

      <div className="relative z-10 w-full max-w-7xl h-full md:h-[90vh] md:px-6 md:py-4 flex flex-row gap-6">
        {/* LEFT SIDEBAR */}
        <div className={`w-full md:w-[320px] lg:w-[380px] flex-col h-full bg-white/40 backdrop-blur-xl border border-white/60 shadow-xl md:rounded-[32px] overflow-hidden ${activeChatId ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-5 pb-2 bg-white/40 backdrop-blur-md sticky top-0 z-20">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Tin nhắn</h2>
            <div className="relative group">
              <Search size={18} className="absolute left-3 top-3 text-gray-400 group-focus-within:text-[#FF9EAA]" />
              <input
                type="text"
                placeholder="Tìm kiếm..."
                className="w-full bg-white/70 pl-10 pr-4 py-2.5 rounded-2xl text-sm border border-transparent focus:border-[#FF9EAA] outline-none font-medium"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
            {chats.map(chat => (
              <ConversationItem
                key={chat.id}
                chatData={chat}
                currentUserId={currentUser?.uid}
                isActive={activeChatId === chat.id}
                onClick={() => setActiveChatId(chat.id)}
              />
            ))}
          </div>
        </div>

        {/* RIGHT CONTENT */}
        <div className={`flex-1 flex-col h-full bg-white/50 backdrop-blur-xl border border-white/60 shadow-2xl md:rounded-[32px] overflow-hidden relative ${activeChatId ? 'flex' : 'hidden md:flex'}`}>
          {activeChatId ? (
            <>
              <div className="h-20 px-4 md:px-6 bg-white/60 backdrop-blur-md border-b border-white flex items-center justify-between shadow-sm z-20">
                <div className="flex items-center gap-3">
                  <button onClick={() => setActiveChatId(null)} className="md:hidden p-2 -ml-2 text-gray-500">
                    <ArrowLeft size={24} />
                  </button>
                  <img
                    src={activeChatUser?.photoURL || "https://i.pravatar.cc/150"}
                    className="w-10 h-10 rounded-full border-2 border-white shadow-sm object-cover"
                  />
                  <div>
                    <h3 className="font-bold text-gray-800">{activeChatUser?.fullName || "Đang tải..."}</h3>
                    <p className="text-xs text-[#FF9EAA] font-bold">Đang hoạt động</p>
                  </div>
                </div>

                <div className="flex gap-2 text-[#FF9EAA]">
                  <button className="p-2 bg-white rounded-full shadow-sm"><Phone size={20} /></button>
                  <button
                    className="p-2 bg-white rounded-full shadow-sm hover:bg-pink-100 transition-colors"
                    onClick={handleStartVideoCall}
                  >
                    <Video size={20} />
                  </button>
                </div>
              </div>

              <div onScroll={handleScroll} className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                {loadingMore && (
                  <div className="flex justify-center p-2">
                    <div className="w-5 h-5 border-2 border-[#FF9EAA] border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}

                {messages.map(msg => (
                  <MessageBubble
                    key={msg.id}
                    msg={msg}
                    currentUserId={currentUser?.uid || ""}
                    activeChatId={activeChatId}
                    userLanguage={userProfile?.language || 'vi'}
                    onJoinCall={handleJoinCall}
                  />
                ))}

                <div ref={messagesEndRef} />
              </div>

              <div className="p-3 md:p-4 bg-white/70 backdrop-blur-md border-t border-white">
                <div className="bg-white rounded-[24px] p-2 flex items-center gap-2 shadow-sm border border-pink-100">
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Nhập tin nhắn..."
                    className="flex-1 bg-transparent border-none outline-none text-gray-700 font-medium py-2 pl-2"
                  />
                  <button
                    onClick={handleSend}
                    className="p-2.5 bg-[#FF9EAA] hover:bg-[#ff8fab] text-white rounded-full shadow-md"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="hidden md:flex flex-col items-center justify-center h-full text-center p-10">
              <div className="w-24 h-24 bg-pink-100 rounded-full flex items-center justify-center mb-4 animate-bounce">
                <Smile size={48} className="text-[#FF9EAA]" />
              </div>
              <h3 className="text-xl font-bold text-gray-700">Chào mừng trở lại!</h3>
              <p className="text-gray-500">Chọn một người bạn để bắt đầu.</p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(255, 158, 170, 0.5);
          border-radius: 20px;
        }
        .animate-float { animation: float linear infinite; }
        @keyframes float {
          0% { transform: translateY(0) rotate(0deg); }
          100% { transform: translateY(0) rotate(0deg); }
        }
      `}</style>
    </div>
  );
}