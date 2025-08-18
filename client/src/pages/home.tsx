import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Crown, Info } from "lucide-react";
import { EmailDisplay } from "@/components/email-display";
import { InboxComponent } from "@/components/inbox";
import { UpgradeModal } from "@/components/upgrade-modal";
import { useTempMail } from "@/hooks/use-temp-mail";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AdSenseBanner } from "@/components/adsense-banner";

export default function Home() {
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const {
    currentEmail,
    messages,
    generateEmail,
    extendTimer,
    initiatePayment,
    refetchMessages,
    isGenerating,
    isExtending,
    isUpgrading,
    isLoadingMessages,
  } = useTempMail();

  const handleUpgrade = () => {
    initiatePayment();
    setIsUpgradeModalOpen(false);
  };

  if (!currentEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center animate-scale-in">
          <div className="relative mb-8">
            <div className="w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto animate-glow" />
            <div className="absolute inset-0 w-20 h-20 border-4 border-purple-500/20 rounded-full mx-auto animate-pulse" />
          </div>
          <p className="text-foreground text-lg font-medium animate-pulse">Generating your temporary email...</p>
          <div className="mt-4 flex justify-center space-x-1">
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 glass-effect border-b border-white/10">
        {/* Top Header AdSense Banner */}
        <div className="glass-effect border-b border-white/5">
          <div className="max-w-4xl mx-auto px-4 py-2">
            <AdSenseBanner 
              adSlot="5792046813" 
              adFormat="banner"
              className="max-w-full"
            />
          </div>
        </div>
        
        <div className="max-w-4xl mx-auto px-4 py-6 animate-slide-up">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="w-12 h-12 gradient-border animate-glow">
                  <div className="w-full h-full flex items-center justify-center rounded-[calc(0.75rem-1px)]">
                    <span className="text-white text-lg font-bold gradient-text">A</span>
                  </div>
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold gradient-text">AlterMail</h1>
                <p className="text-muted-foreground text-sm">Anonymous. Secure. Temporary.</p>
              </div>
            </div>

            <Button
              onClick={() => setIsUpgradeModalOpen(true)}
              className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white flex items-center space-x-2 px-6 py-3 rounded-xl hover-lift animate-glow"
            >
              <Crown className="w-5 h-5" />
              <span className="font-semibold">Upgrade to Pro</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex max-w-6xl mx-auto relative z-10">
        {/* Sidebar Ad - Desktop Only */}
        <aside className="hidden lg:block w-48 p-4 sticky top-0 h-screen">
          <div className="space-y-6">
            <div className="glass-card p-4 rounded-xl animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <AdSenseBanner 
                adSlot="6813579204" 
                adFormat="vertical"
                className="max-w-full"
              />
            </div>
            <div className="glass-card p-4 rounded-xl animate-slide-up" style={{ animationDelay: '0.4s' }}>
              <AdSenseBanner 
                adSlot="7924681357" 
                adFormat="rectangle"
                className="max-w-full"
              />
            </div>
          </div>
        </aside>

        <main className="flex-1 px-4 py-8 space-y-8 min-w-0">
        {/* API Status Alert */}
        <div className="glass-card p-6 rounded-xl border border-amber-500/20 animate-slide-up">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-amber-500/20 rounded-lg">
              <Info className="h-5 w-5 text-amber-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-amber-300 mb-2">Setup Required</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                To receive real emails, you need to subscribe to the RapidAPI Temp Mail Basic plan (free) at{' '}
                <a 
                  href="https://rapidapi.com/Privatix/api/temp-mail" 
                  target="_blank" 
                  className="text-primary hover:text-primary/80 underline font-medium transition-colors"
                >
                  rapidapi.com/Privatix/api/temp-mail
                </a>
                . Demo messages appear randomly to show functionality.
              </p>
            </div>
          </div>
        </div>

        {/* Email Display */}
        <div className="animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <EmailDisplay
            email={currentEmail.email}
            expiresAt={new Date(currentEmail.expiresAt)}
            isPremium={currentEmail.isPremium}
            onExtend={extendTimer}
            onRefresh={generateEmail}
            isExtending={isExtending}
            isRefreshing={isGenerating}
          />
        </div>

        {/* Google AdSense Banner - Top */}
        <div className="glass-card p-4 rounded-xl animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <AdSenseBanner adSlot="2468013579" />
        </div>

        {/* Inbox */}
        <div className="animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <InboxComponent
            messages={messages}
            onRefresh={refetchMessages}
            isRefreshing={isLoadingMessages}
          />
        </div>

        {/* Google AdSense Banner - Bottom */}
        <div className="glass-card p-4 rounded-xl animate-slide-up" style={{ animationDelay: '0.6s' }}>
          <AdSenseBanner adSlot="3579024681" />
        </div>

        {/* Footer AdSense Banner - Leaderboard */}
        <div className="mt-8 glass-card p-4 rounded-xl animate-slide-up" style={{ animationDelay: '0.7s' }}>
          <AdSenseBanner 
            adSlot="4681357902" 
            adFormat="leaderboard"
            className="max-w-2xl mx-auto"
          />
        </div>
        </main>

        {/* Right Sidebar Ad - Desktop Only */}
        <aside className="hidden xl:block w-48 p-4 sticky top-0 h-screen">
          <div className="space-y-6">
            <AdSenseBanner 
              adSlot="8135792046" 
              adFormat="vertical"
              className="max-w-full"
            />
            <AdSenseBanner 
              adSlot="9246813579" 
              adFormat="rectangle"
              className="max-w-full"
            />
          </div>
        </aside>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              © 2025 TempMail Pro. Secure temporary email service.
            </p>
            <div className="flex items-center space-x-6">
              <a href="#" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                Privacy
              </a>
              <a href="#" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                Terms
              </a>
              <a href="#" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                Support
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        onUpgrade={handleUpgrade}
        isUpgrading={isUpgrading}
      />
    </div>
  );
}