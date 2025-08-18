import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Copy, Plus, RefreshCw, Shield, Clock } from "lucide-react";
import { useTimer } from "@/hooks/use-timer";
import { cn } from "@/lib/utils";

interface EmailDisplayProps {
  email: string;
  expiresAt: Date;
  isPremium: boolean;
  onExtend: () => void;
  onRefresh: () => void;
  isExtending?: boolean;
  isRefreshing?: boolean;
}

export function EmailDisplay({ 
  email, 
  expiresAt, 
  isPremium, 
  onExtend, 
  onRefresh,
  isExtending,
  isRefreshing 
}: EmailDisplayProps) {
  const { toast } = useToast();
  const { timeRemaining, progress, formatTime, getTimerClass } = useTimer(expiresAt);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(email);
      toast({
        title: "Copied!",
        description: "Email address copied to clipboard",
      });
    } catch (error) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = email;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      toast({
        title: "Copied!",
        description: "Email address copied to clipboard",
      });
    }
  };

  return (
    <div className="glass-card rounded-xl border border-white/10 hover-lift">
      <CardContent className="p-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="p-3 bg-primary/20 rounded-xl">
              <Shield className="w-8 h-8 text-primary" />
            </div>
          </div>
          <h2 className="text-2xl font-bold gradient-text mb-3">
            Your Temporary Email Address
          </h2>
          <p className="text-muted-foreground">
            Valid for{' '}
            <span className="font-semibold text-primary">
              {isPremium ? '24 hours' : '10 minutes'}
            </span>{' '}
            • Auto-generated • No registration required
          </p>
        </div>

        {/* Email Display */}
        <div className="gradient-border mb-6">
          <div className="glass-effect rounded-[calc(0.75rem-1px)] p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="text-2xl font-bold text-foreground email-display break-all mb-2">
                  {email}
                </div>
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                Anonymous • Secure • Self-destructing
              </div>
            </div>
              <Button 
                onClick={copyToClipboard}
                className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white px-8 py-3 shrink-0 rounded-xl hover-lift animate-glow font-semibold"
              >
                <Copy className="w-5 h-5 mr-2" />
                Copy
              </Button>
            </div>
          </div>
        </div>

        {/* Timer and Actions */}
        <div className="glass-effect rounded-xl p-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 flex-1">
              {/* Countdown Timer */}
              <div className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl font-bold border",
                timeRemaining < 120 ? "bg-red-500/20 border-red-500/30 text-red-400" : 
                timeRemaining < 300 ? "bg-amber-500/20 border-amber-500/30 text-amber-400" : 
                "bg-green-500/20 border-green-500/30 text-green-400"
              )}>
                <Clock className="w-5 h-5" />
                <span className="text-lg">{formatTime(timeRemaining)}</span>
              </div>

              {/* Progress Bar */}
              <div className="flex-1 max-w-md">
                <div className="text-xs text-muted-foreground mb-2">
                  Time Remaining
                </div>
                <Progress 
                  value={progress} 
                  className={cn(
                    "h-3 rounded-full",
                    timeRemaining < 120 ? "timer-danger" : 
                    timeRemaining < 300 ? "timer-warning" : "timer-success"
                  )}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Button
                variant="outline"
                onClick={onExtend}
                disabled={isExtending}
                className="glass-effect border-primary/30 hover:bg-primary/20 text-primary hover:text-primary px-6 py-3 rounded-xl hover-lift"
              >
                <Plus className="w-5 h-5 mr-2" />
                {isExtending ? "Extending..." : "Extend Time"}
              </Button>

              <Button
                variant="outline"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="glass-effect border-white/20 hover:bg-white/10 text-foreground px-6 py-3 rounded-xl hover-lift"
              >
                <RefreshCw className={cn("w-5 h-5 mr-2", isRefreshing && "animate-spin")} />
                {isRefreshing ? "Generating..." : "New Email"}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </div>
  );
}
