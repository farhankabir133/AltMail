import { useState, useEffect, useRef } from "react";
// Notification sound asset
import notificationSound from "../assets/sound_effect.wav";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Inbox, User, ShoppingCart, Share } from "lucide-react";
import { MessageDetail } from "./message-detail";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  sender: string;
  subject: string;
  textBody?: string;
  receivedAt: Date;
}

interface InboxProps {
  messages: Message[];
  onRefresh: () => void;
  onForward?: (messageId: string) => void;
  isRefreshing?: boolean;
}

export function InboxComponent({
  messages,
  onRefresh,
  onForward,
  isRefreshing,
}: InboxProps) {
  // Ref to store previous messages length
  const prevMessagesLength = useRef(messages.length);
  // Ref for audio element
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (messages.length > prevMessagesLength.current) {
      // Play notification sound
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      }
    }
    prevMessagesLength.current = messages.length;
  }, [messages]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const handleMessageClick = (message: Message) => {
    setSelectedMessage(message);
    setIsDetailOpen(true);
  };

  const handleCloseDetail = () => {
    setIsDetailOpen(false);
    setSelectedMessage(null);
  };

  const getMessageIcon = (sender: string) => {
    if (
      sender.includes("shop") ||
      sender.includes("order") ||
      sender.includes("cart")
    ) {
      return <ShoppingCart className="w-4 h-4 text-green-600" />;
    }
    return <User className="w-4 h-4 text-blue-600" />;
  };

  const getMessagePreview = (textBody?: string) => {
    if (!textBody) return "No preview available";
    return textBody.length > 100
      ? textBody.substring(0, 100) + "..."
      : textBody;
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;

    return date.toLocaleDateString();
  };

  return (
    <>
      {/* Hidden audio element for notification */}
      <audio ref={audioRef} src={notificationSound} preload="auto" style={{ display: 'none' }} />
      <Card className="glass-card rounded-xl border hover-lift border-border">
      <CardHeader className="pb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary/20 rounded-lg">
              <Inbox className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-bold gradient-text">Inbox</h3>
              <p className="text-muted-foreground text-sm">
                Real-time message updates
              </p>
            </div>
            <Badge
              variant="outline"
              className="bg-primary/20 text-primary border-border px-3 py-1 rounded-lg font-bold"
            >
              {messages.length}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="text-muted-foreground hover:text-foreground"
            >
              <RefreshCw
                className={cn("w-4 h-4", isRefreshing && "animate-spin")}
              />
            </Button>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse-slow" />
              Live updates
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {messages.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Inbox className="w-8 h-8 text-gray-400" />
            </div>
            <h4 className="text-lg font-medium text-gray-900 mb-2">
              No messages yet
            </h4>
            <p className="text-gray-600">
              Messages sent to your temporary email will appear here instantly.
            </p>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {[...messages].reverse().map((message) => (
              <div
                key={message.id}
                className="p-6 transition-colors duration-200 cursor-pointer"
                onClick={() => handleMessageClick(message)}
                style={{ borderBottom: '1px solid var(--border)' }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-card">
                        {getMessageIcon(message.sender)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold truncate text-foreground">
                          {message.sender}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {formatTimestamp(message.receivedAt)}
                        </div>
                      </div>
                    </div>
                    <div className="mb-2">
                      <h4 className="font-medium line-clamp-1 text-foreground">
                        {message.subject}
                      </h4>
                    </div>
                    <p className="text-sm line-clamp-2 text-muted-foreground">
                      {getMessagePreview(message.textBody)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {onForward && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onForward(message.id);
                        }}
                        className="text-gray-600 hover:text-gray-900"
                      >
                        <Share className="w-4 h-4" />
                      </Button>
                    )}
                    <div className="w-3 h-3 bg-blue-500 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <MessageDetail
        message={selectedMessage}
        isOpen={isDetailOpen}
        onClose={handleCloseDetail}
        onForward={onForward}
      />
    </Card>
    </>
  );
}
