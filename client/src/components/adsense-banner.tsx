import { useEffect } from "react";

interface AdSenseBannerProps {
  adSlot: string;
  adFormat?: string;
  fullWidthResponsive?: boolean;
  className?: string;
}

export function AdSenseBanner({ 
  adSlot, 
  adFormat = "auto", 
  fullWidthResponsive = true,
  className = ""
}: AdSenseBannerProps) {
  useEffect(() => {
    try {
      // Load AdSense script if not already loaded
      if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9453027387148804';
        script.crossOrigin = 'anonymous';
        document.head.appendChild(script);
      }

      // Push the ad
      if (window.adsbygoogle) {
        window.adsbygoogle.push({});
      }
    } catch (error) {
      console.error('AdSense error:', error);
    }
  }, []);

  // In development/demo mode, show placeholder
  if (process.env.NODE_ENV === 'development' || !adSlot.includes('ca-pub-')) {
    return (
      <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
        <div className="text-center text-gray-500 text-sm mb-2">Advertisement</div>
        <div className="bg-gradient-to-r from-blue-100 to-purple-100 rounded-lg h-24 flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-700 mb-1">Google AdSense</div>
            <div className="text-sm text-gray-500">Ad space ready for integration</div>
          </div>
        </div>
        <div className="mt-2 text-xs text-gray-400 text-center">
          Replace with your AdSense publisher ID and ad slot
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
      <div className="text-center text-gray-500 text-sm mb-2">Advertisement</div>
      <ins 
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client="ca-pub-9453027387148804"
        data-ad-slot={adSlot}
        data-ad-format={adFormat}
        data-full-width-responsive={fullWidthResponsive.toString()}
      />
    </div>
  );
}

// Extend window type for TypeScript
declare global {
  interface Window {
    adsbygoogle: any[];
  }
}