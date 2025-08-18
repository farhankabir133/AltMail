import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Share, Copy, User, Calendar, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Message {
  id: string;
  sender: string;
  subject: string;
  textBody?: string;
  htmlBody?: string;
  receivedAt: Date;
}

interface MessageDetailProps {
  message: Message | null;
  isOpen: boolean;
  onClose: () => void;
  onForward?: (messageId: string) => void;
}

export function MessageDetail({ message, isOpen, onClose, onForward }: MessageDetailProps) {
  const [viewMode, setViewMode] = useState<'text' | 'html'>('text');
  const { toast } = useToast();

  if (!message) return null;

  const copyMessageContent = async () => {
    try {
      const content = viewMode === 'html' ? message.htmlBody || message.textBody : message.textBody;
      await navigator.clipboard.writeText(content || '');
      toast({
        title: "Copied!",
        description: "Message content copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy message content",
        variant: "destructive",
      });
    }
  };

  const copyEmailAddress = async () => {
    try {
      await navigator.clipboard.writeText(message.sender);
      toast({
        title: "Copied!",
        description: "Sender email address copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy email address",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-xl font-semibold">Message Details</DialogTitle>
          <DialogDescription className="text-sm text-gray-600">
            View and manage email message content
          </DialogDescription>
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              {message.htmlBody && (
                <div className="flex rounded-lg border border-gray-200 p-1">
                  <Button
                    variant={viewMode === 'text' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('text')}
                    className="text-xs px-3 py-1"
                  >
                    Text
                  </Button>
                  <Button
                    variant={viewMode === 'html' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('html')}
                    className="text-xs px-3 py-1"
                  >
                    HTML
                  </Button>
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={copyMessageContent}
                className="flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy
              </Button>
              {onForward && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onForward(message.id)}
                  className="flex items-center gap-2"
                >
                  <Share className="w-4 h-4" />
                  Forward
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-4">
          {/* Message Header */}
          <Card className="border-gray-200">
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {message.subject}
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="w-4 h-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">{message.sender}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={copyEmailAddress}
                              className="h-6 px-2 text-xs text-gray-500 hover:text-gray-700"
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600 ml-11">
                        <Calendar className="w-4 h-4" />
                        <span>{format(message.receivedAt, 'PPP p')}</span>
                        <Badge variant="outline" className="ml-2">New</Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Message Content */}
          <Card className="border-gray-200">
            <CardContent className="p-0">
              <div className="max-h-96 overflow-auto">
                {viewMode === 'html' && message.htmlBody ? (
                  <div className="p-6">
                    <div 
                      className="prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: message.htmlBody }}
                    />
                  </div>
                ) : (
                  <div className="p-6">
                    <pre className="whitespace-pre-wrap font-sans text-sm text-gray-900 leading-relaxed">
                      {message.textBody || 'No text content available'}
                    </pre>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="shrink-0 pt-4 border-t border-gray-200">
          <div className="flex justify-end">
            <Button onClick={onClose} variant="outline">
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}