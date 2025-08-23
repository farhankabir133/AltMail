import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Share, Copy, User, Calendar } from "lucide-react";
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
      toast({ title: 'Copied!', description: 'Message content copied to clipboard' });
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to copy message content', variant: 'destructive' });
    }
  };

  const copyEmailAddress = async () => {
    try {
      await navigator.clipboard.writeText(message.sender);
      toast({ title: 'Copied!', description: 'Sender email address copied to clipboard' });
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to copy email address', variant: 'destructive' });
    }
  };

  const handleForward = async () => {
    try {
      const to = window.prompt('Forward to (destination email address):');
      if (!to) return;
      const resp = await fetch(`/api/message/${message.id}/forward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ to }),
      });
      let json: any = {};
      try { json = await resp.json(); } catch (_) {}
      if (resp.ok) {
        toast({ title: 'Forwarded', description: `Message forwarded to ${to}` });
        window.dispatchEvent(new CustomEvent('message-forwarded', { detail: { id: message.id, to } }));
      } else {
        toast({ title: 'Error', description: (json && json.error) || `Failed to forward message (status ${resp.status})`, variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to forward message', variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    try {
      if (!window.confirm('Delete this message? This cannot be undone.')) return;
      const resp = await fetch(`/api/message/${message.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      let json: any = {};
      try { json = await resp.json(); } catch (_) {}
      if (resp.ok) {
        toast({ title: 'Deleted', description: 'Message deleted' });
        window.dispatchEvent(new CustomEvent('message-deleted', { detail: { id: message.id } }));
        onClose();
      } else {
        toast({ title: 'Error', description: (json && json.error) || `Failed to delete message (status ${resp.status})`, variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to delete message', variant: 'destructive' });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col dialog-theme">
        <DialogHeader className="shrink-0">
          <DialogTitle style={{ color: 'var(--card-foreground)' }}>Message Details</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">View and manage email message content</DialogDescription>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              {message.htmlBody && (
                <div className="flex rounded-lg border border-border p-1">
                  <Button variant={viewMode === 'text' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('text')} className="text-xs px-3 py-1">Text</Button>
                  <Button variant={viewMode === 'html' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('html')} className="text-xs px-3 py-1">HTML</Button>
                </div>
              )}

              <Button variant="outline" size="sm" onClick={copyMessageContent} className="flex items-center gap-2"><Copy className="w-4 h-4" />Copy</Button>

              <Button variant="outline" size="sm" onClick={() => onForward ? onForward(message.id) : handleForward()} className="flex items-center gap-2"><Share className="w-4 h-4" />Forward</Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-4">
          <Card className="border-border bg-card">
            <CardContent className="p-4 dialog-theme">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--card-foreground)' }}>{message.subject}</h3>

                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-card"><User className="w-4 h-4" style={{ color: 'var(--primary)' }} /></div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium" style={{ color: 'var(--card-foreground)' }}>{message.sender}</span>
                            <Button variant="ghost" size="sm" onClick={copyEmailAddress} className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"><Copy className="w-3 h-3" /></Button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-muted-foreground ml-11"><Calendar className="w-4 h-4" /><span>{format(message.receivedAt, 'PPP p')}</span><Badge variant="outline" className="ml-2">New</Badge></div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card flex-1">
            <CardContent className="p-0 dialog-theme flex flex-col">
              <div className="flex-1 overflow-auto">
                {viewMode === 'html' && message.htmlBody ? (
                  <div className="p-6"><div className="prose prose-sm max-w-none" style={{ color: 'var(--card-foreground)' }} dangerouslySetInnerHTML={{ __html: message.htmlBody }} /></div>
                ) : (
                  <div className="p-6"><pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed" style={{ color: 'var(--card-foreground)' }}>{message.textBody || 'No text content available'}</pre></div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="shrink-0 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="flex justify-end items-center gap-2">
            <Button onClick={handleForward} variant="ghost" className="text-sm"><Share className="w-4 h-4 mr-2" />Forward</Button>
            <Button onClick={handleDelete} variant="ghost" className="text-sm text-destructive"><Copy className="w-4 h-4 mr-2" />Delete</Button>
            <Button onClick={onClose} variant="outline">Close</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}