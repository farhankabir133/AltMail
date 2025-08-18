import { useState, useEffect } from "react";

export function useTimer(expiresAt: Date) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  useEffect(() => {
    const updateTimeRemaining = () => {
      const now = new Date();
      const expiry = new Date(expiresAt);
      const diff = Math.max(0, expiry.getTime() - now.getTime());
      setTimeRemaining(Math.floor(diff / 1000));
    };

    // Update immediately
    updateTimeRemaining();

    // Update every second
    const interval = setInterval(updateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const formatTime = (seconds: number) => {
    if (seconds >= 3600) {
      // More than 1 hour - show hours and minutes
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return `${hours}h ${minutes}m`;
    } else {
      // Less than 1 hour - show minutes and seconds
      const minutes = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
  };

  const getTotalDuration = () => {
    // For free emails: 10 minutes = 600 seconds
    // For premium emails: 24 hours = 86400 seconds
    const now = new Date();
    const created = new Date(expiresAt.getTime() - (10 * 60 * 1000)); // Assume 10 minutes for free
    const expiry = new Date(expiresAt);
    const totalDuration = expiry.getTime() - created.getTime();
    return Math.max(1, Math.floor(totalDuration / 1000)); // Avoid division by zero
  };

  const progress = Math.max(0, Math.min(100, (timeRemaining / getTotalDuration()) * 100));

  const getTimerClass = () => {
    if (timeRemaining < 120) { // Less than 2 minutes
      return "bg-red-100 text-red-800";
    } else if (timeRemaining < 300) { // Less than 5 minutes
      return "bg-yellow-100 text-yellow-800";
    } else {
      return "bg-green-100 text-green-800";
    }
  };

  return {
    timeRemaining,
    progress,
    formatTime,
    getTimerClass,
  };
}
