import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/Button";
import { UserPlus, LogIn, X } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignUp: () => void;
  onSignIn: () => void;
  service: string;
  data?: Record<string, any>;
}

const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSignUp,
  onSignIn,
  service,
  data
}) => {
  const getServiceTitle = () => {
    switch (service) {
      case "send-money":
        return "Send Money";
      case "sell-crypto":
        return "Sell Crypto";
      default:
        return "Complete Transaction";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm mx-auto bg-white border border-gray-200 shadow-lg rounded-xl">
        <DialogHeader className="text-center pb-4">
          <div className="flex justify-between items-center mb-3">
            <DialogTitle className="text-xl font-semibold text-gray-900">
              {getServiceTitle()}
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-6 w-6 p-0 hover:bg-gray-100 rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription className="text-sm text-gray-600">
            Sign in or create an account to continue
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* New User - Sign Up */}
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-1.5 bg-green-600 rounded-md">
                <UserPlus className="h-4 w-4 text-white" />
              </div>
                              <h3 className="font-medium text-gray-900">New to Require.ng?</h3>
            </div>
            <p className="text-xs text-gray-600 mb-3">
              Create your account in minutes
            </p>
            <Button
              onClick={onSignUp}
              className="w-full h-10 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg text-sm"
            >
              Create Account
            </Button>
          </div>

          {/* Existing User - Sign In */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-1.5 bg-blue-600 rounded-md">
                <LogIn className="h-4 w-4 text-white" />
              </div>
              <h3 className="font-medium text-gray-900">Already have an account?</h3>
            </div>
            <p className="text-xs text-gray-600 mb-3">
              Sign in to continue
            </p>
            <Button
              onClick={onSignIn}
              variant="outline"
              className="w-full h-10 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white font-medium rounded-lg text-sm"
            >
              Sign In
            </Button>
          </div>
        </div>

        {/* Minimal Transaction Summary */}
        {data && (
          <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <h4 className="font-medium text-gray-900 text-sm mb-2">Transaction Summary</h4>
            {service === "send-money" && (
              <div className="text-xs text-gray-600">
                <div className="flex justify-between">
                  <span>Amount:</span>
                  <span className="font-medium">
                    {data.sendCurrency} {parseFloat(data.amount || "0").toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Recipient:</span>
                  <span className="font-medium truncate ml-2">{data.recipientName}</span>
                </div>
              </div>
            )}
            {service === "sell-crypto" && (
              <div className="text-xs text-gray-600">
                <div className="flex justify-between">
                  <span>Amount:</span>
                  <span className="font-medium">
                    {data.cryptoAmount} {data.selectedCrypto}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Network:</span>
                  <span className="font-medium">{data.selectedNetwork}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;
