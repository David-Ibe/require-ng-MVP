import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { profileAPI } from '@/services/api';
import { toast } from 'sonner';

interface KYCProtectionOptions {
  redirectTo?: string;
  showToast?: boolean;
  allowPending?: boolean;
  allowApproved?: boolean;
  allowVerified?: boolean;
}

export const useKYCProtection = (options: KYCProtectionOptions = {}) => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [isProtected, setIsProtected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const {
    redirectTo = '/kyc',
    showToast = true,
    allowPending = false,
    allowApproved = true,
    allowVerified = true
  } = options;

  useEffect(() => {
    // Only sync KYC from backend once when user changes, not on every render
    const syncKYC = async () => {
      try {
        if (!user) return;
        
        // Check if we already have KYC status to avoid unnecessary API calls
        const currentKycStatus = (user as any).kycStatus || (user as any).kyc_status;
        if (currentKycStatus && currentKycStatus !== 'unverified') {
          console.log('🔄 KYC status already available, skipping API call');
          return;
        }
        
        const res = await profileAPI.getProfile();
        const raw = (res as any).data?.data || (res as any).data;
        if (raw) {
          // Update auth user with latest KYC
          (window as any).console?.log?.('🔄 Syncing KYC status from backend:', raw.kyc_status || raw.kycStatus);
          const nextStatus = raw.kyc_status || raw.kycStatus;
          const nextLevel = raw.kyc_level || raw.kycLevel;
          const isVerified = ['approved','verified'].includes(nextStatus);
          updateUser({ kycStatus: nextStatus, kycLevel: nextLevel, isVerified } as any);
        }
      } catch (_) {
        // Ignore sync errors
      }
    };

    // Only sync once when user changes
    if (user?.id) {
      syncKYC();
    }

    const checkKYCStatus = () => {
      setIsLoading(true);

      if (!user) {
        setIsProtected(false);
        setIsLoading(false);
        return;
      }

      const kycStatus = (user as any).kycStatus || (user as any).kyc_status;
      let requiresKYC = false;
      let message = '';

      switch (kycStatus) {
        case 'unverified':
        case 'rejected':
          requiresKYC = true;
          message = 'Identity verification required to access this feature.';
          break;
        case 'pending':
          if (!allowPending) {
            requiresKYC = true;
            message = 'Your identity verification is under review. Please wait for approval.';
          }
          break;
        case 'approved':
          if (!allowApproved) {
            requiresKYC = true;
            message = 'Additional verification required for this feature.';
          }
          break;
        case 'verified':
          if (!allowVerified) {
            requiresKYC = true;
            message = 'Enhanced verification required for this feature.';
          }
          break;
        default:
          // Default to requiring KYC for unknown statuses
          requiresKYC = true;
          message = 'Identity verification required to access this feature.';
      }

      setIsProtected(requiresKYC);
      setIsLoading(false);

      if (requiresKYC) {
        if (showToast) {
          toast.error(message, {
            action: {
              label: 'Complete Verification',
              onClick: () => navigate(redirectTo)
            }
          });
        }
        
        // Auto-redirect after a short delay
        setTimeout(() => {
          navigate(redirectTo);
        }, 2000);
      }
    };

    checkKYCStatus();
  }, [user, redirectTo, showToast, allowPending, allowApproved, allowVerified, navigate]);

  return {
    isProtected,
    isLoading,
    kycStatus: user?.kycStatus,
    canAccess: !isProtected && !isLoading
  };
};

// Hook for checking specific KYC requirements
export const useKYCRequirement = (requiredLevel: 'basic' | 'enhanced' | 'full' = 'basic') => {
  const { user } = useAuth();
  
  const checkKYCLevel = () => {
    if (!user) return false;

    const kycStatus = user.kycStatus;
    const kycLevel = user.kycLevel || 'none';

    // Map status and level to access
    switch (requiredLevel) {
      case 'basic':
        return ['approved', 'verified'].includes(kycStatus) || kycLevel === 'basic';
      case 'enhanced':
        return kycStatus === 'verified' || ['enhanced', 'full'].includes(kycLevel);
      case 'full':
        return kycStatus === 'verified' && kycLevel === 'full';
      default:
        return false;
    }
  };

  return {
    hasRequiredLevel: checkKYCLevel(),
    currentLevel: user?.kycLevel || 'none',
    currentStatus: user?.kycStatus
  };
};
