import React from 'react';
import { AlertTriangle, CheckCircle, Clock, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface KYCVerificationBannerProps {
  onDismiss?: () => void;
  variant?: 'dashboard' | 'transaction' | 'modal';
}

const KYCVerificationBanner: React.FC<KYCVerificationBannerProps> = ({ 
  onDismiss, 
  variant = 'dashboard' 
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Determine KYC status and appropriate messaging
  const getKYCStatus = () => {
    if (!user) return null;
    
    switch (user.kycStatus) {
      case 'unverified':
        return {
          status: 'unverified',
          icon: AlertTriangle,
          title: 'Complete Identity Verification',
          message: 'Verify your identity to unlock full platform features and increase your transaction limits.',
          buttonText: 'Start Verification',
          buttonAction: () => navigate('/kyc'),
          color: 'yellow',
          dismissible: true
        };
      case 'pending':
        return {
          status: 'pending',
          icon: Clock,
          title: 'Verification Under Review',
          message: 'Your identity verification is being reviewed. This usually takes 1-3 business days.',
          buttonText: 'Check Status',
          buttonAction: () => navigate('/kyc'),
          color: 'blue',
          dismissible: true
        };
      case 'rejected':
        return {
          status: 'rejected',
          icon: AlertTriangle,
          title: 'Verification Rejected',
          message: 'Your identity verification was rejected. Please resubmit your documents.',
          buttonText: 'Resubmit Documents',
          buttonAction: () => navigate('/kyc'),
          color: 'red',
          dismissible: false
        };
      case 'approved':
      case 'verified':
        return {
          status: 'verified',
          icon: CheckCircle,
          title: 'Identity Verified',
          message: 'Your identity has been successfully verified. You can now access all platform features.',
          buttonText: 'View Profile',
          buttonAction: () => navigate('/profile'),
          color: 'green',
          dismissible: true
        };
      default:
        return {
          status: 'unverified',
          icon: AlertTriangle,
          title: 'Complete Identity Verification',
          message: 'Verify your identity to unlock full platform features and increase your transaction limits.',
          buttonText: 'Start Verification',
          buttonAction: () => navigate('/kyc'),
          color: 'yellow',
          dismissible: true
        };
    }
  };

  const kycInfo = getKYCStatus();
  
  if (!kycInfo || kycInfo.status === 'verified') {
    return null; // Don't show banner for verified users
  }

  const Icon = kycInfo.icon;
  
  const getColorClasses = (color: string) => {
    switch (color) {
      case 'yellow':
        return {
          container: 'bg-yellow-50 border-yellow-200',
          icon: 'text-yellow-600',
          title: 'text-yellow-900',
          message: 'text-yellow-800',
          button: 'bg-yellow-600 hover:bg-yellow-700 text-white'
        };
      case 'blue':
        return {
          container: 'bg-blue-50 border-blue-200',
          icon: 'text-blue-600',
          title: 'text-blue-900',
          message: 'text-blue-800',
          button: 'bg-blue-600 hover:bg-blue-700 text-white'
        };
      case 'red':
        return {
          container: 'bg-red-50 border-red-200',
          icon: 'text-red-600',
          title: 'text-red-900',
          message: 'text-red-800',
          button: 'bg-red-600 hover:bg-red-700 text-white'
        };
      default:
        return {
          container: 'bg-gray-50 border-gray-200',
          icon: 'text-gray-600',
          title: 'text-gray-900',
          message: 'text-gray-800',
          button: 'bg-gray-600 hover:bg-gray-700 text-white'
        };
    }
  };

  const colors = getColorClasses(kycInfo.color);

  if (variant === 'modal') {
    return (
      <div className={`rounded-lg border p-6 ${colors.container}`}>
        <div className="flex items-start space-x-4">
          <Icon className={`h-6 w-6 mt-0.5 flex-shrink-0 ${colors.icon}`} />
          <div className="flex-1">
            <h3 className={`text-lg font-semibold ${colors.title} mb-2`}>
              {kycInfo.title}
            </h3>
            <p className={`text-sm ${colors.message} mb-4`}>
              {kycInfo.message}
            </p>
            <div className="flex space-x-3">
              <Button 
                onClick={kycInfo.buttonAction}
                className={colors.button}
                size="sm"
              >
                {kycInfo.buttonText}
              </Button>
              {kycInfo.dismissible && onDismiss && (
                <Button 
                  onClick={onDismiss}
                  variant="outline"
                  size="sm"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Maybe Later
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'transaction') {
    return (
      <div className={`rounded-lg border p-4 mb-6 ${colors.container}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Icon className={`h-5 w-5 ${colors.icon}`} />
            <div>
              <h4 className={`font-semibold ${colors.title}`}>
                {kycInfo.title}
              </h4>
              <p className={`text-sm ${colors.message}`}>
                {kycInfo.message}
              </p>
            </div>
          </div>
          <Button 
            onClick={kycInfo.buttonAction}
            className={colors.button}
            size="sm"
          >
            {kycInfo.buttonText}
          </Button>
        </div>
      </div>
    );
  }

  // Dashboard variant (default)
  return (
    <div className={`rounded-lg border p-6 mb-6 ${colors.container}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-4">
          <Icon className={`h-6 w-6 mt-0.5 flex-shrink-0 ${colors.icon}`} />
          <div className="flex-1">
            <h3 className={`text-lg font-semibold ${colors.title} mb-2`}>
              {kycInfo.title}
            </h3>
            <p className={`text-sm ${colors.message} mb-4`}>
              {kycInfo.message}
            </p>
            <Button 
              onClick={kycInfo.buttonAction}
              className={colors.button}
              size="sm"
            >
              {kycInfo.buttonText}
            </Button>
          </div>
        </div>
        {kycInfo.dismissible && onDismiss && (
          <button
            onClick={onDismiss}
            className={`p-1 rounded-full hover:bg-${kycInfo.color}-100 transition-colors`}
          >
            <X className="h-4 w-4 text-gray-500" />
          </button>
        )}
      </div>
    </div>
  );
};

export default KYCVerificationBanner;
