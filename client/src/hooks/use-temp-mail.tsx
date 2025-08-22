import { useState, useEffect } from "react";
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

  // Merge fetched messages incrementally into localMessages to avoid duplicates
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

      const merged = [...prev, ...newOnes];
      merged.sort((a, b) => new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime());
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
