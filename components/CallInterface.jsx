"use client";

import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export default function CallInterface({ 
  isOpen, 
  onClose, 
  localStream, 
  remoteStream, 
  isIncoming, 
  callerName, 
  onAnswer, 
  onEnd,
  isVideoCall = true
}) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, isOpen]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, isOpen]);

  const toggleMic = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !isMicOn;
      });
      setIsMicOn(!isMicOn);
    }
  };

  const toggleCamera = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = !isCameraOn;
      });
      setIsCameraOn(!isCameraOn);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-4xl p-0 overflow-hidden bg-black border-none h-[80vh] flex flex-col">
        <DialogHeader className="sr-only">
          <DialogTitle>{isVideoCall ? 'Video' : 'Audio'} Call with {callerName}</DialogTitle>
          <DialogDescription>
            Call interface for {isVideoCall ? 'video' : 'voice'} communication.
          </DialogDescription>
        </DialogHeader>

        {/* Main Video Area */}
        <div className="relative flex-1 bg-neutral-900 flex items-center justify-center">
          {remoteStream ? (
            <video 
              ref={remoteVideoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-4 animate-pulse">
              <div className="w-24 h-24 rounded-full bg-neutral-700 flex items-center justify-center">
                <span className="text-4xl text-white font-semibold">
                  {callerName?.[0]?.toUpperCase()}
                </span>
              </div>
              <p className="text-white text-lg">
                {isIncoming ? `${callerName} is calling...` : `Calling ${callerName}...`}
              </p>
            </div>
          )}

          {/* Local Video Overlay */}
          <div className="absolute bottom-4 right-4 w-32 h-48 bg-neutral-800 rounded-lg overflow-hidden shadow-xl border border-neutral-700">
             {/* If video is off, show avatar or icon */}
             <video 
               ref={localVideoRef} 
               autoPlay 
               playsInline 
               muted 
               className={`w-full h-full object-cover ${!isVideoCall ? 'hidden' : ''}`}
             />
             {!isVideoCall && (
               <div className="w-full h-full flex items-center justify-center text-white">
                 <Mic className="w-8 h-8 opacity-50" />
               </div>
             )}
          </div>
        </div>

        {/* Controls */}
        <div className="bg-neutral-900/90 backdrop-blur p-6 flex justify-center gap-6">
          {isIncoming && !remoteStream ? (
            // Incoming Call Controls
            <div className="flex gap-8 w-full justify-center">
              <Button 
                onClick={onEnd}
                className="h-16 w-16 rounded-full bg-red-500 hover:bg-red-600 shadow-lg"
              >
                <PhoneOff className="w-8 h-8 text-white" />
              </Button>
              <div className="flex flex-col items-center justify-center gap-1">
                 <span className="text-white text-sm font-medium">Answer</span>
                 <Button 
                   onClick={onAnswer}
                   className="h-16 w-16 rounded-full bg-green-500 hover:bg-green-600 shadow-lg animate-bounce"
                 >
                   <Phone className="w-8 h-8 text-white" />
                 </Button>
              </div>
            </div>
          ) : (
            // Active Call / Outgoing Controls
            <>
              <Button 
                variant="outline" 
                size="icon" 
                className={`h-12 w-12 rounded-full border-none ${isMicOn ? 'bg-neutral-700 text-white' : 'bg-red-500 text-white'}`}
                onClick={toggleMic}
              >
                {isMicOn ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
              </Button>

              {isVideoCall && (
                <Button 
                  variant="outline" 
                  size="icon" 
                  className={`h-12 w-12 rounded-full border-none ${isCameraOn ? 'bg-neutral-700 text-white' : 'bg-red-500 text-white'}`}
                  onClick={toggleCamera}
                >
                  {isCameraOn ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
                </Button>
              )}

              <Button 
                variant="destructive" 
                size="icon" 
                className="h-12 w-12 rounded-full bg-red-600 hover:bg-red-700"
                onClick={onEnd}
              >
                <PhoneOff className="w-6 h-6" />
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
