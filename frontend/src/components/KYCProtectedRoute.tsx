import React from 'react';
import { useKYCProtection } from '@/hooks/useKYCProtection';
import { RefreshCw } from 'lucide-react';
import KYCVerificationBanner from './KYCVerificationBanner';

interface KYCProtectedRouteProps {
  children: React.ReactNode;
  requiredLevel?: 'basic' | 'enhanced' | 'full';
  fallback?: React.ReactNode;
  showBanner?: boolean;
  redirectTo?: string;
}

const KYCProtectedRoute: React.FC<KYCProtectedRouteProps> = ({
  children,
  requiredLevel = 'basic',
  fallback,
  showBanner = true,
  redirectTo = '/kyc'
}) => {
  const { isProtected, isLoading, canAccess } = useKYCProtection({
    redirectTo,
    showToast: false, // We'll handle messaging with the banner
    allowPending: false,
    allowApproved: requiredLevel === 'basic',
    allowVerified: true
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-500" />
      </div>
    );
  }

  if (isProtected) {
    return (
      <div className="min-h-screen bg-gray-50">
        {showBanner && (
          <div className="max-w-4xl mx-auto px-6 py-8">
            <KYCVerificationBanner variant="modal" />
          </div>
        )}
        {fallback && (
          <div className="max-w-4xl mx-auto px-6 py-8">
            {fallback}
          </div>
        )}
      </div>
    );
  }

  return <>{children}</>;
};

export default KYCProtectedRoute;
