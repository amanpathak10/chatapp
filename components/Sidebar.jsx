"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, MessageSquare, LogOut, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function Sidebar({ currentUser, activeConversation, onSelectConversation, onLogout }) {
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [searchingContacts, setSearchingContacts] = useState(false);

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (error) {
      console.error("Failed to fetch conversations", error);
    }
  };

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 3000); // Polling for new messages/conversations
    return () => clearInterval(interval);
  }, []);

  const handleSearchContacts = async (query) => {
    if (!query.trim()) {
      setContacts([]);
      return;
    }
    setSearchingContacts(true);
    try {
      const res = await fetch(`/api/users?search=${query}`);
      if (res.ok) {
        setContacts(await res.json());
      }
    } catch (error) {
      console.error("Search contacts failed", error);
    } finally {
      setSearchingContacts(false);
    }
  };

  const startNewChat = async (userId) => {
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId: userId }),
      });
      
      if (res.ok) {
        const conversation = await res.json();
        setConversations(prev => {
          if (prev.find(c => c._id === conversation._id)) return prev;
          return [conversation, ...prev];
        });
        onSelectConversation(conversation._id);
        setIsNewChatOpen(false);
        setSearchQuery("");
      }
    } catch (error) {
      console.error("Failed to start chat", error);
    }
  };

  const getOtherParticipant = (conversation) => {
    return conversation.participants.find(p => p._id !== currentUser._id) || {};
  };

  const formatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString();
  };

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv => {
    const other = getOtherParticipant(conv);
    const name = other.fullName || other.username || "";
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex h-full w-full flex-col bg-background border-r border-border/50">
      {/* Sidebar Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-border/50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border border-border">
             {currentUser.avatar ? (
                <img src={currentUser.avatar} alt="Me" className="h-full w-full object-cover" />
             ) : (
                <span className="text-primary font-semibold">{currentUser.username?.[0]?.toUpperCase()}</span>
             )}
          </div>
          <h1 className="font-semibold text-lg hidden sm:block">Chats</h1>
        </div>
        
        <div className="flex items-center gap-1">
          <Dialog open={isNewChatOpen} onOpenChange={setIsNewChatOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" title="New Chat">
                <Plus className="w-5 h-5" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Message</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <Input 
                  placeholder="Search people..." 
                  onChange={(e) => handleSearchContacts(e.target.value)}
                />
                <div className="max-h-[300px] overflow-y-auto space-y-2">
                  {contacts.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground py-4">
                      {searchingContacts ? "Searching..." : "Type to find people"}
                    </p>
                  ) : (
                    contacts.map(user => (
                      <div 
                        key={user._id}
                        onClick={() => startNewChat(user._id)}
                        className="flex items-center gap-3 p-2 hover:bg-secondary rounded-lg cursor-pointer"
                      >
                         <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="font-medium text-primary">{user.username[0].toUpperCase()}</span>
                         </div>
                         <div>
                           <p className="font-medium">{user.fullName || user.username}</p>
                           <p className="text-xs text-muted-foreground">@{user.username}</p>
                         </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Button variant="ghost" size="icon" title="Logout" onClick={onLogout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search conversations..." 
            className="pl-9 bg-secondary/50 border-none h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {filteredConversations.length === 0 ? (
          <div className="text-center py-8 px-4 text-muted-foreground">
             <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
             <p className="text-sm">No conversations found.</p>
          </div>
        ) : (
          filteredConversations.map(conv => {
            const other = getOtherParticipant(conv);
            const isActive = activeConversation === conv._id;
            
            return (
              <div
                key={conv._id}
                onClick={() => onSelectConversation(conv._id)}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all",
                  isActive 
                    ? "bg-primary/10 hover:bg-primary/15" 
                    : "hover:bg-secondary/50"
                )}
              >
                <div className="relative shrink-0">
                  <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center overflow-hidden border border-border/50">
                    {other.avatar ? (
                      <img src={other.avatar} alt="User" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-lg font-medium text-foreground">{other.username?.[0]?.toUpperCase()}</span>
                    )}
                  </div>
                  {/* Online indicator placeholder - purely visual for now */}
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full"></span>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className={cn("font-medium truncate text-sm", isActive ? "text-primary" : "text-foreground")}>
                      {other.fullName || other.username}
                    </h3>
                    {conv.lastMessageAt && (
                      <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                        {formatTime(conv.lastMessageAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate pr-2">
                    {conv.lastMessageBy === currentUser._id && "You: "}
                    {conv.lastMessage || <span className="italic opacity-70">Start a conversation</span>}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
