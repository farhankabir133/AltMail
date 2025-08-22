import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Crown } from "lucide-react";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgrade: () => void;
  isUpgrading?: boolean;
}

export function UpgradeModal({ isOpen, onClose, onUpgrade, isUpgrading }: UpgradeModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Crown className="w-8 h-8 text-yellow-600" />
            </div>
            <DialogTitle className="text-xl font-bold text-gray-900 mb-2">
              Upgrade to Pro
            </DialogTitle>
            <p className="text-gray-600">
              Get 24-hour custom domain emails with premium features
            </p>
          </div>
        </DialogHeader>

        {/* Pricing Options */}
        <div className="space-y-4 mb-6">
          <div className="border-2 border-primary rounded-lg p-4 bg-blue-50">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-gray-900">24-Hour Premium</h4>
                <p className="text-sm text-gray-600">
                  Custom domain email valid for 24 hours
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">$2.99</div>
                <div className="text-sm text-gray-600">one-time</div>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Button */}
        <Button
          onClick={onUpgrade}
          disabled={isUpgrading}
          className="w-full bg-primary hover:bg-primary/90 text-white py-3 mb-4"
        >
          {isUpgrading ? "Processing..." : "Pay with SSLCommerz"}
        </Button>

        <Button
          variant="ghost"
          onClick={onClose}
          className="w-full text-gray-600 hover:text-gray-900"
        >
          Maybe later
        </Button>
      </DialogContent>
    </Dialog>
  );
}
