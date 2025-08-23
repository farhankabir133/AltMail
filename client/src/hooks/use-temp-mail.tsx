import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface TempEmail {
  id: string;
  email: string;
  expiresAt: string;
  isPremium: boolean;
}

interface Message {
  id: string;
  sender: string;
  subject: string;
  textBody?: string;
  htmlBody?: string;
  receivedAt: Date;
}

export function useTempMail() {
  const [currentEmail, setCurrentEmail] = useState<TempEmail | null>(null);
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const audioCtxRef = useRef<AudioContext | null>(null);
  const unlockedRef = useRef(false);
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  // Prepare AudioContext and unlock on first user interaction (required by browsers)
  useEffect(() => {
    const unlockAudio = () => {
      try {
        if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        unlockedRef.current = true;
        // attempt to preload sound_effect.wav
        try {
          const base = window.location.origin;
          fetch(`${base}/src/assets/sound_effect.wav`).then(async (r) => {
            if (!r.ok) return;
            const ab = await r.arrayBuffer();
            const ctx = audioCtxRef.current!;
            try {
              const buf = await ctx.decodeAudioData(ab);
              (audioBufferRef as any).current = buf;
            } catch (e) {
              // ignore decode errors
            }
          }).catch(() => {});
        } catch (e) {}
      } catch (e) {
        // ignore
      }
    };

    window.addEventListener('click', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  const playBeep = () => {
    try {
      const ctx = audioCtxRef.current || new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      // prefer decoded WAV if available
      const buf = (audioBufferRef as any).current as AudioBuffer | undefined;
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        return;
      }

      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 880; // A5 beep
      g.gain.value = 0.0001;
      o.connect(g);
      g.connect(ctx.destination);
      const now = ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
      o.start(now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      o.stop(now + 0.5);
    } catch (e) {
      // ignore audio errors
    }
  };

  // Generate new email
  const generateEmailMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/email/generate');
      return response.json();
    },
    onSuccess: (data) => {
  setCurrentEmail(data);
  // reset local messages when a new email is generated
  setLocalMessages([]);
      toast({
        title: "Success",
        description: "New email generated successfully!",
      });
      // Invalidate messages query
      if (currentEmail) {
        queryClient.invalidateQueries({ queryKey: ['/api/email', currentEmail.id, 'messages'] });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate email. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Extend email timer
  const extendTimerMutation = useMutation({
    mutationFn: async () => {
      if (!currentEmail) throw new Error('No email selected');
      const response = await apiRequest('POST', `/api/email/${currentEmail.id}/extend`);
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentEmail(data);
      toast({
        title: "Timer Extended",
        description: `Email extended by ${data.isPremium ? '1 hour' : '5 minutes'}!`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to extend timer. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Fetch messages
  const { data: messages = [], refetch: refetchMessages, isLoading: isLoadingMessages } = useQuery({
    queryKey: ['/api/email', currentEmail?.id, 'messages'],
    enabled: !!currentEmail?.id,
    refetchInterval: 5000, // Poll every 5 seconds
  });

  // Merge fetched messages incrementally into localMessages to avoid duplicates; newest-first
  useEffect(() => {
    if (!Array.isArray(messages)) return;

    const incoming: Message[] = messages.map((m: any) => ({
      id: m.id,
      sender: m.sender,
      subject: m.subject,
      textBody: m.textBody || m.text || m.intro || '',
      htmlBody: m.htmlBody || m.html || undefined,
      receivedAt: m.receivedAt ? new Date(m.receivedAt) : new Date(),
    }));

    setLocalMessages((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const newOnes = incoming.filter((inc) => !existingIds.has(inc.id));
      if (newOnes.length === 0) return prev;

      // place newest messages at the front
      const merged = [...newOnes, ...prev];
      merged.sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());

      // play sound and show toast for each new message (best-effort)
      for (const nm of newOnes) {
        playBeep();
        try {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const n = new Notification(nm.subject || 'New message', { body: (nm.textBody || '').slice(0, 180) || nm.sender, tag: nm.id });
            n.onclick = () => { try { window.focus(); } catch (e) {} };
          }
        } catch (e) {}
      }

      return merged;
    });
  }, [messages]);

  // Payment initiation
  const initiatePaymentMutation = useMutation({
    mutationFn: async () => {
      if (!currentEmail) throw new Error('No email selected');
      const response = await apiRequest('POST', '/api/payment/initiate', {
        tempEmailId: currentEmail.id,
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success && data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        toast({
          title: "Error",
          description: "Failed to initiate payment. Please try again.",
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to initiate payment. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Auto-generate email on first load
  useEffect(() => {
    if (!currentEmail) {
      generateEmailMutation.mutate();
    }
  }, []);

  // Request Notification permission once (so we can show desktop notifications when messages arrive)
  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      try {
        Notification.requestPermission();
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // SSE: subscribe to server-sent events for live message updates for the current email
  useEffect(() => {
    if (!currentEmail?.id) return;

    const url = `/api/email/${currentEmail.id}/stream`;
    const es = new EventSource(url);

    const onMessageEvent = (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data);
        const incoming: Message = {
          id: data.id,
          sender: data.sender,
          subject: data.subject,
          textBody: data.textBody || data.text || data.intro || '',
          htmlBody: data.htmlBody || data.html || undefined,
          receivedAt: data.receivedAt ? new Date(data.receivedAt) : new Date(),
        };

        setLocalMessages((prev) => {
          if (prev.find((m) => m.id === incoming.id)) return prev;
          const merged = [incoming, ...prev];
          merged.sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());

          // play beep for incoming SSE message
          playBeep();

          return merged;
        });

        // Show a desktop notification so users get alerted even when on other tabs
        try {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const title = incoming.subject || 'New message';
            const body = (incoming.textBody || '').slice(0, 180) || incoming.sender;
            const n = new Notification(title, { body, tag: incoming.id });
            // optional: focus the tab when user clicks the notification
            n.onclick = () => {
              try { window.focus(); } catch (e) {}
            };
          }
        } catch (e) {
          // ignore notification errors
        }
      } catch (e) {
        // ignore parse errors
      }
    };

    es.addEventListener('message', onMessageEvent as EventListener);
    es.onerror = () => {
      es.close();
    };

    return () => {
      es.removeEventListener('message', onMessageEvent as EventListener);
      es.close();
    };
  }, [currentEmail?.id]);

  // Listen to local window events for message deletions and forwards (dispatched by components)
  useEffect(() => {
    const onDeleted = (ev: Event) => {
      try {
        const detail = (ev as CustomEvent).detail as any;
        const id = detail?.id;
        if (!id) return;
        setLocalMessages((prev) => prev.filter((m) => m.id !== id));
      } catch (e) {}
    };

    const onForwarded = (ev: Event) => {
      try {
        const detail = (ev as CustomEvent).detail as any;
        const id = detail?.id;
        if (!id) return;
        // Optionally mark message as forwarded; for now we remove it from list to reflect change
        setLocalMessages((prev) => prev.map((m) => m.id === id ? { ...m } : m));
      } catch (e) {}
    };

    window.addEventListener('message-deleted', onDeleted as EventListener);
    window.addEventListener('message-forwarded', onForwarded as EventListener);

    return () => {
      window.removeEventListener('message-deleted', onDeleted as EventListener);
      window.removeEventListener('message-forwarded', onForwarded as EventListener);
    };
  }, [currentEmail?.id]);

  // Check for payment status in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');
    
    if (paymentStatus) {
      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
      
      switch (paymentStatus) {
        case 'success':
          toast({
            title: "Payment Successful!",
            description: "Your account has been upgraded to Pro. Email is now valid for 24 hours.",
          });
          // Refresh current email data
          if (currentEmail) {
            generateEmailMutation.mutate();
          }
          break;
        case 'failed':
          toast({
            title: "Payment Failed",
            description: "Payment was not completed. Please try again.",
            variant: "destructive",
          });
          break;
        case 'cancelled':
          toast({
            title: "Payment Cancelled",
            description: "Payment was cancelled.",
            variant: "destructive",
          });
          break;
        case 'error':
          toast({
            title: "Payment Error",
            description: "An error occurred during payment processing.",
            variant: "destructive",
          });
          break;
      }
    }
  }, []);

  return {
    currentEmail,
  // expose incremental deduplicated messages
  messages: localMessages,
    generateEmail: generateEmailMutation.mutate,
    extendTimer: extendTimerMutation.mutate,
    initiatePayment: initiatePaymentMutation.mutate,
    refetchMessages,
    isGenerating: generateEmailMutation.isPending,
    isExtending: extendTimerMutation.isPending,
    isUpgrading: initiatePaymentMutation.isPending,
    isLoadingMessages,
  };
}
