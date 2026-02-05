"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import AuthPage from "@/components/AuthPage";
import Sidebar from "@/components/Sidebar";
import ChatWindow from "@/components/ChatWindow";
import CallInterface from "@/components/CallInterface";
import { Loader2 } from "lucide-react";
import Peer from "peerjs";

export default function Home() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeConversation, setActiveConversation] = useState(null);

  // Call States
  const [peer, setPeer] = useState(null);
  const [isCallOpen, setIsCallOpen] = useState(false);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [isVideoCall, setIsVideoCall] = useState(true);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [currentCall, setCurrentCall] = useState(null);
  const [callerInfo, setCallerInfo] = useState(null);

  // Mobile view state
  const [showSidebar, setShowSidebar] = useState(true);

  // --- Auth & Peer Init ---
  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user?._id && !peer) {
      const newPeer = new Peer();
      newPeer.on('open', (id) => {
        setPeer(newPeer);
      });

      newPeer.on('call', (call) => {
        setCurrentCall(call);
      });

      return () => newPeer.destroy();
    }
  }, [user]);

  // --- Call Signaling (Global Listener) ---
  useEffect(() => {
    if (!user) return;

    const checkIncomingCalls = async () => {
      try {
        const res = await fetch("/api/conversations");
        if (res.ok) {
          const convs = await res.json();
          for (const conv of convs) {
            if (conv.lastMessageBy !== user._id && conv.lastMessage?.includes("call")) {
              const resMsg = await fetch(`/api/conversations/${conv._id}/messages`);
              const messages = await resMsg.json();
              const lastMsg = messages[messages.length - 1];
              
              const isFresh = (new Date() - new Date(lastMsg.createdAt)) < 10000;
              if (lastMsg.messageType === 'call' && lastMsg.sender._id !== user._id && isFresh && !isCallOpen) {
                const other = conv.participants.find(p => p._id !== user._id);
                setCallerInfo({ ...other, callId: lastMsg.callId });
                setIsVideoCall(lastMsg.content.includes("video"));
                setIsIncomingCall(true);
                setIsCallOpen(true);
              }
            }
          }
        }
      } catch (err) {
        console.error("Global call listener error", err);
      }
    };

    const interval = setInterval(checkIncomingCalls, 4000);
    return () => clearInterval(interval);
  }, [user, isCallOpen]);

  // --- Call Actions ---
  const handleAnswerCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: isVideoCall, audio: true });
      setLocalStream(stream);
      
      if (callerInfo?.callId) {
        const call = peer.call(callerInfo.callId, stream);
        setCurrentCall(call);
        call.on('stream', (rs) => setRemoteStream(rs));
      }
    } catch (err) {
      console.error("Answer error", err);
    }
  };

  const handleEndCall = () => {
    if (currentCall) currentCall.close();
    if (localStream) localStream.getTracks().forEach(t => t.stop());
    setLocalStream(null);
    setRemoteStream(null);
    setIsCallOpen(false);
    setIsIncomingCall(false);
    setCurrentCall(null);
  };

  const handleStartCall = async (participant, video = true) => {
    if (!peer) return;
    setIsVideoCall(video);
    setCallerInfo(participant);
    setIsIncomingCall(false);
    setIsCallOpen(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video, audio: true });
      setLocalStream(stream);

      await fetch(`/api/conversations/${activeConversation}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          content: video ? "Started a video call" : "Started a voice call", 
          messageType: 'call',
          callId: peer.id
        }),
      });

      peer.on('call', (call) => {
        call.answer(stream);
        setCurrentCall(call);
        call.on('stream', (rs) => setRemoteStream(rs));
      });

    } catch (err) {
      console.error("Start call error", err);
      handleEndCall();
    }
  };

  // --- Existing Logic ---
  useEffect(() => {
    const convId = searchParams.get('conversation');
    if (convId) {
      setActiveConversation(convId);
      setShowSidebar(false);
    }
  }, [searchParams]);

  useEffect(() => {
    if (activeConversation) {
      router.replace(`/?conversation=${activeConversation}`);
    } else {
      router.replace('/');
    }
  }, [activeConversation, router]);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Auth check failed", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setActiveConversation(null);
    router.push('/');
  };

  const handleSelectConversation = (id) => {
    setActiveConversation(id);
    if (window.innerWidth < 768) {
      setShowSidebar(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage onLogin={setUser} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Global Call Interface */}
      <CallInterface 
        isOpen={isCallOpen}
        onClose={handleEndCall}
        localStream={localStream}
        remoteStream={remoteStream}
        isIncoming={isIncomingCall}
        callerName={callerInfo?.fullName || callerInfo?.username || "Unknown"}
        onAnswer={handleAnswerCall}
        onEnd={handleEndCall}
        isVideoCall={isVideoCall}
      />

      {/* Sidebar */}
      <div className={`${showSidebar ? 'flex' : 'hidden'} w-full md:flex md:w-[400px] flex-none border-r h-full`}>
        <Sidebar
          currentUser={user}
          activeConversation={activeConversation}
          onSelectConversation={handleSelectConversation}
          onLogout={handleLogout}
        />
      </div>

      {/* Chat Window */}
      <div className={`${!showSidebar ? 'flex' : 'hidden'} md:flex flex-1 min-w-0 flex-col h-full`}>
        <ChatWindow
          conversationId={activeConversation}
          currentUser={user}
          onBack={() => setShowSidebar(true)}
          onStartCall={handleStartCall}
        />
      </div>
    </div>
  );
}