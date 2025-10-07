import React from 'react';
import { CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useNavigate } from 'react-router-dom';

const getKycStatusIndicator = (status: string) => {
    switch (status) {
        case 'approved':
            return {
                icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
                text: 'Verified',
                color: 'text-green-600',
                message: 'Your account is fully verified. Enjoy unlimited transactions.'
            };
        case 'pending':
            return {
                icon: <Clock className="h-5 w-5 text-yellow-500" />,
                text: 'Pending Review',
                color: 'text-yellow-600',
                message: 'Your verification is being reviewed. Please wait for approval.'
            };
        case 'rejected':
            return {
                icon: <AlertTriangle className="h-5 w-5 text-red-500" />,
                text: 'Verification Failed',
                color: 'text-red-600',
                message: 'There was an issue with your verification. Please try again.'
            };
        default:
            return {
                icon: <AlertTriangle className="h-5 w-5 text-red-500" />,
                text: 'Unverified',
                color: 'text-red-600',
                message: 'Your account is unverified. Please complete KYC to unlock full features.'
            };
    }
};

interface ProfileHeaderProps {
    user: {
        firstName: string;
        lastName: string;
        email: string;
        kycStatus?: string;
        id?: string;
        userId?: string;
        profileImage?: string;
    };
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({ user }) => {
    const navigate = useNavigate();
    const kycStatus = getKycStatusIndicator((user as any)?.kycStatus || (user as any)?.kyc_status || 'unverified');
    
    // Placeholder for profile image - you can replace this with a real image
    const profileImage = user.profileImage || `https://ui-avatars.com/api/?name=${user.firstName}+${user.lastName}&background=random`;

    return (
        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Status</h2>
            
            <div className="flex items-center space-x-6">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200">
                    <img src={profileImage} alt={`${user.firstName} ${user.lastName}`} className="w-full h-full object-cover" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-gray-900">{user.firstName} {user.lastName}</h3>
                    <p className="text-sm text-gray-500">{user.email}</p>
                    <p className="text-xs text-gray-400 mt-1">User ID: {user.id || user.userId || '—'}</p>
                </div>
            </div>

            <div className="mt-6 flex items-center space-x-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                {kycStatus.icon}
                <div>
                    <p className={`font-semibold text-sm ${kycStatus.color}`}>{kycStatus.text}</p>
                    <p className="text-xs text-gray-600">{kycStatus.message}</p>
                </div>
            </div>
            {kycStatus.text !== 'Verified' && (
                 <Button className="mt-4 w-full md:w-auto" onClick={() => navigate('/kyc')}>
                     Complete Verification
                 </Button>
            )}
        </section>
    );
};

export default ProfileHeader;
