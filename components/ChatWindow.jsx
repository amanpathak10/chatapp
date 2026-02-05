"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, ArrowLeft, MoreVertical, Phone, Video, Search, Paperclip, Smile, Mic, Image as ImageIcon, FileText, X, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function ChatWindow({ conversationId, currentUser, onBack, onStartCall }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [participant, setParticipant] = useState(null);
  const [loadingConversation, setLoadingConversation] = useState(false);
  
  // States for features
  const [isUploading, setIsUploading] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Typing & Recording
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const typingTimeoutRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  
  // Refs
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  // --- Data Fetching ---

  const fetchConversationDetails = async () => {
    if (!conversationId) return;
    setLoadingConversation(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}`);
      if (res.ok) {
        const data = await res.json();
        // Find the other participant
        // Ensure we have participants array and it's not empty
        if (data.participants && data.participants.length > 0) {
           const other = data.participants.find(p => p._id.toString() !== currentUser._id.toString()) || data.participants[0];
           setParticipant(other);
        }
      } else {
        console.error("Fetch conversation failed", res.status);
      }
    } catch (error) {
      console.error("Failed to fetch conversation details", error);
    } finally {
      setLoadingConversation(false);
    }
  };

  const fetchMessages = async () => {
    if (!conversationId) return;
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (error) {
      console.error("Failed to fetch messages", error);
    }
  };

  useEffect(() => {
    if (conversationId) {
      setMessages([]);
      fetchConversationDetails();
      fetchMessages();
      const interval = setInterval(fetchMessages, 3000); // Polling every 3s
      return () => clearInterval(interval);
    }
  }, [conversationId, currentUser._id]);

  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // --- Actions ---

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages?search=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
      }
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleJumpToMessage = (messageId) => {
    setIsSearchOpen(false);
    setTimeout(() => {
      const element = document.getElementById(`message-${messageId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Optional: Add a highlight effect class temporarily
        element.style.transition = "background-color 0.5s";
        const originalBg = element.style.backgroundColor;
        element.style.backgroundColor = "rgba(var(--primary), 0.1)";
        setTimeout(() => {
          element.style.backgroundColor = originalBg;
        }, 2000);
      } else {
        // If we had pagination, we would fetch the surrounding messages here.
        // For now, if it's not in DOM, it might be loading or failed.
        console.warn("Message element not found in DOM");
      }
    }, 300);
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!inputValue.trim()) return;

    const content = inputValue;
    setInputValue("");
    inputRef.current?.focus();

    try {
      await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, messageType: 'text' }),
      });
      fetchMessages();
    } catch (error) {
      console.error("Failed to send", error);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const uploadRes = await fetch('/api/media/upload', { method: 'POST', body: formData });
      if (!uploadRes.ok) throw new Error('Upload failed');
      const uploadData = await uploadRes.json();

      let messageType = 'document';
      if (file.type.startsWith('image/')) messageType = 'image';
      else if (file.type.startsWith('audio/')) messageType = 'audio';

      const messageFormData = new FormData();
      messageFormData.append('messageType', messageType);
      messageFormData.append('mediaUrl', uploadData.url);
      messageFormData.append('fileName', uploadData.fileName);
      messageFormData.append('fileSize', uploadData.fileSize.toString());
      messageFormData.append('content', '');

      await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: messageFormData,
      });
      fetchMessages();
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], `recording-${Date.now()}.webm`, { type: 'audio/webm' });
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());

        // Upload
        await handleFileUpload(audioFile);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingDuration(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Error starting recording:", error);
      alert("Could not access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Input Handlers ---

  const triggerFileInput = (accept) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.click();
    }
  };

  const handleTyping = (e) => {
    setInputValue(e.target.value);
    
    if (!isTyping) {
      setIsTyping(true);
    }
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 2000);
  };

  // --- Rendering Helpers ---

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderMessageContent = (msg) => {
    switch (msg.messageType) {
      case 'image':
        return (
          <div className="rounded-lg overflow-hidden my-1">
            <img src={msg.mediaUrl} alt="Shared" className="max-w-full max-h-72 object-cover" />
          </div>
        );
      case 'audio':
        return (
          <div className="flex items-center gap-3 bg-secondary/50 p-2 rounded-md min-w-[200px]">
            <div className="p-2 bg-primary/10 rounded-full">
              <Mic className="w-4 h-4 text-primary" />
            </div>
            <audio controls className="h-8 w-full max-w-[200px]">
              <source src={msg.mediaUrl} type="audio/webm" />
            </audio>
          </div>
        );
      case 'document':
        return (
          <a href={msg.mediaUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 bg-secondary/50 p-3 rounded-md hover:bg-secondary transition-colors group">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded text-blue-600 dark:text-blue-300">
              <FileText className="w-5 h-5" />
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="font-medium text-sm truncate group-hover:underline">{msg.fileName || 'Document'}</div>
              <div className="text-xs text-muted-foreground">{msg.fileSize ? `${Math.round(msg.fileSize / 1024)} KB` : 'File'}</div>
            </div>
          </a>
        );
      case 'call':
        return (
          <div className="flex items-center gap-2 italic text-muted-foreground">
             <Phone className="w-4 h-4" />
             <span>{msg.content}</span>
          </div>
        );
      default:
        return <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>;
    }
  };

  // --- Views ---

  if (!conversationId) {
    return (
      <div className="hidden md:flex h-full flex-col items-center justify-center bg-background text-muted-foreground">
        <div className="p-8 text-center space-y-6 max-w-md animate-in fade-in duration-500">
          <div className="mx-auto w-24 h-24 bg-primary/5 rounded-full flex items-center justify-center">
             <div className="text-4xl">👋</div>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Welcome to Chat</h2>
            <p className="text-muted-foreground">Select a conversation from the sidebar to start messaging.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background relative">
      {/* Header */}
      <header className="h-16 px-4 border-b border-border/50 flex items-center justify-between bg-card/50 backdrop-blur-sm sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="md:hidden -ml-2" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          
          {loadingConversation ? (
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-full bg-secondary animate-pulse" />
               <div className="space-y-1">
                 <div className="h-4 w-24 bg-secondary animate-pulse rounded" />
                 <div className="h-3 w-16 bg-secondary animate-pulse rounded" />
               </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border border-border">
                {participant?.avatar ? (
                  <img src={participant.avatar} alt={participant.username} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-semibold text-primary">{participant?.username?.[0]?.toUpperCase()}</span>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-base text-foreground leading-none">
                  {loadingConversation 
                    ? "Loading..." 
                    : (participant?.fullName || participant?.username || "Unknown User")
                  }
                </h3>
                <span className="text-xs text-muted-foreground flex items-center gap-1 mt-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
                  Online
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 text-muted-foreground">
           <Button variant="ghost" size="icon" title="Search messages" onClick={() => setIsSearchOpen(true)}>
             <Search className="w-5 h-5" />
           </Button>
           <Button variant="ghost" size="icon" onClick={() => onStartCall(participant, false)} title="Voice Call">
             <Phone className="w-5 h-5" />
           </Button>
           <Button variant="ghost" size="icon" onClick={() => onStartCall(participant, true)} title="Video Call">
             <Video className="w-5 h-5" />
           </Button>
           <Button variant="ghost" size="icon">
             <MoreVertical className="w-5 h-5" />
           </Button>
        </div>
      </header>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {messages.length === 0 && !loadingConversation && (
           <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
             <span className="text-sm">No messages yet. Say hi!</span>
           </div>
        )}

        {messages.map((msg, i) => {
          const isMe = msg.sender._id === currentUser._id;
          const showAvatar = !isMe && (i === 0 || messages[i-1].sender._id !== msg.sender._id);

          return (
            <div key={msg._id} id={`message-${msg._id}`} className={`flex w-full gap-2 ${isMe ? "justify-end" : "justify-start"}`}>
              {!isMe && (
                <div className={`w-8 h-8 flex-shrink-0 ${showAvatar ? 'opacity-100' : 'opacity-0'}`}>
                  {participant?.avatar ? (
                     <img src={participant.avatar} className="w-8 h-8 rounded-full object-cover" />
                  ) : (
                     <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs">
                       {participant?.username?.[0]}
                     </div>
                  )}
                </div>
              )}
              
              <div className={`flex flex-col ${isMe ? "items-end" : "items-start"} max-w-[75%] md:max-w-[60%]`}>
                <div 
                  className={`
                    px-4 py-2 rounded-2xl text-sm shadow-sm relative group
                    ${isMe 
                      ? "bg-primary text-primary-foreground rounded-tr-sm" 
                      : "bg-card border border-border rounded-tl-sm text-card-foreground"}
                  `}
                >
                  {renderMessageContent(msg)}
                  <div className={`text-[10px] mt-1 opacity-70 flex items-center gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {formatTime(msg.createdAt)}
                    {isMe && <span>✓</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} className="h-1" />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-background border-t border-border/50">
        <form onSubmit={handleSend} className="flex items-end gap-2 max-w-4xl mx-auto">
          {/* Attachments (Hidden when recording) */}
          {!isRecording && (
            <div className="flex items-center gap-1 pb-2">
              <Button 
                type="button" variant="ghost" size="icon" 
                className="text-muted-foreground hover:text-foreground"
                onClick={() => triggerFileInput('*/*')}
              >
                <Paperclip className="w-5 h-5" />
              </Button>
              <Button 
                type="button" variant="ghost" size="icon" 
                className="text-muted-foreground hover:text-foreground hidden sm:inline-flex"
                onClick={() => triggerFileInput('image/*')}
              >
                <ImageIcon className="w-5 h-5" />
              </Button>
            </div>
          )}

          <div className="flex-1 bg-secondary/30 rounded-2xl flex items-center gap-2 px-3 py-2 border border-transparent focus-within:border-primary/30 transition-all min-h-[44px]">
            {isRecording ? (
              <div className="flex-1 flex items-center gap-3 text-red-500 animate-pulse px-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <span className="font-medium">{formatDuration(recordingDuration)}</span>
                <span className="text-muted-foreground text-sm font-normal ml-auto">Recording audio...</span>
              </div>
            ) : (
              <>
                <Input 
                  ref={inputRef}
                  value={inputValue}
                  onChange={handleTyping}
                  placeholder="Type a message..." 
                  className="flex-1 bg-transparent border-none shadow-none focus-visible:ring-0 px-0 h-auto min-h-[24px] max-h-32 py-1"
                />
                <Button 
                  type="button" variant="ghost" size="icon" 
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                >
                  <Smile className="w-5 h-5" />
                </Button>
              </>
            )}
          </div>

          {/* Action Button: Send or Mic or Stop */}
          {inputValue.trim() ? (
            <Button 
              type="submit" 
              size="icon" 
              className="rounded-full h-10 w-10 shrink-0 transition-transform scale-100"
            >
               <Send className="w-4 h-4" />
            </Button>
          ) : isRecording ? (
             <Button 
              type="button" 
              size="icon" 
              onClick={stopRecording}
              className="rounded-full h-10 w-10 shrink-0 bg-red-500 hover:bg-red-600 text-white transition-all animate-pulse"
            >
               <Send className="w-4 h-4" /> {/* Send/Stop icon */}
            </Button>
          ) : (
            <Button 
              type="button" 
              size="icon" 
              onClick={startRecording}
              className="rounded-full h-10 w-10 shrink-0 bg-secondary hover:bg-secondary/80 text-foreground transition-transform"
            >
               <Mic className="w-5 h-5" />
            </Button>
          )}
        </form>
        
        {/* Helper text/indicators */}
        {isUploading && (
          <div className="text-xs text-primary text-center mt-1 animate-pulse">
            Uploading media...
          </div>
        )}
      </div>

      {/* Hidden File Input */}
      <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => handleFileUpload(e.target.files[0])} />
      
      {/* Search Modal */}
       <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Search in Conversation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
             <div className="flex gap-2">
               <Input 
                 placeholder="Search messages..." 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
               />
               <Button onClick={handleSearch} disabled={isSearching}>
                 {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
               </Button>
             </div>
             
             <div className="max-h-[300px] overflow-y-auto space-y-2">
               {searchResults.length === 0 && searchQuery && !isSearching ? (
                 <p className="text-center text-sm text-muted-foreground py-4">No matches found.</p>
               ) : (
                 searchResults.map(msg => (
                   <div 
                     key={msg._id} 
                     className="p-3 rounded-lg border hover:bg-secondary/50 cursor-pointer transition-colors"
                     onClick={() => handleJumpToMessage(msg._id)}
                   >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-xs text-primary">{msg.sender.username}</span>
                        <span className="text-[10px] text-muted-foreground">{new Date(msg.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm line-clamp-2 text-muted-foreground">
                        {msg.messageType === 'text' ? msg.content : <span className="italic">[{msg.messageType}]</span>}
                      </p>
                   </div>
                 ))
               )}
               {searchResults.length === 0 && !searchQuery && (
                 <p className="text-center text-sm text-muted-foreground py-4">Type to search history</p>
               )}
             </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}