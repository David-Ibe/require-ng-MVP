import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useAuth } from '@/contexts/AuthContext';
import { profileAPI } from '@/services/api';
import { toast } from 'sonner';

// Import sub-components
import ProfileHeader from '../components/profile/ProfileHeader';
import AccountSettings from '../components/profile/AccountSettings';
import TransactionHistory from '../components/profile/TransactionHistory';
import BankAccountManager from '../components/profile/BankAccountManager';

const ProfilePage = () => {
    useScrollToTop();
    const { user, refreshUser } = useAuth();
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    const fetchUserProfile = async () => {
        setLoading(true);
        try {
            // Try to fetch from API first
            const response = await profileAPI.getProfile();
            const raw = response.data?.data || response.data;
            // Normalize backend fields -> UI model expected by ProfileHeader
            const mapped = raw ? {
                id: raw.id ?? raw.user_id ?? raw.userId,
                userId: raw.user_id ?? raw.userId ?? raw.id,
                firstName: raw.first_name ?? raw.firstName ?? raw.first ?? '',
                lastName: raw.last_name ?? raw.lastName ?? raw.last ?? '',
                email: raw.email ?? '',
                kycStatus: raw.kyc_status ?? raw.kycStatus ?? 'unverified',
                profileImage: raw.profile_image ?? raw.profileImage,
                recentTransactions: raw.recentTransactions ?? raw.transactions ?? [],
                bankAccounts: raw.bankAccounts ?? []
            } : null;
            setUserData(mapped);
        } catch (err) {
            console.error('Failed to fetch user profile:', err);
            // Fallback to current user data when backend is not available
            console.log('🔄 Using current user data as fallback for ProfilePage demo');
            setUserData({
                id: (user as any)?.id ?? (user as any)?.userId,
                userId: (user as any)?.userId ?? (user as any)?.id,
                firstName: (user as any)?.firstName ?? (user as any)?.first_name ?? '',
                lastName: (user as any)?.lastName ?? (user as any)?.last_name ?? '',
                email: (user as any)?.email ?? '',
                kycStatus: (user as any)?.kycStatus ?? (user as any)?.kyc_status ?? 'unverified',
                profileImage: (user as any)?.profileImage,
                recentTransactions: [],
                bankAccounts: []
            });
        } finally {
            setLoading(false);
        }
    };

    const handleRefreshUser = async () => {
        setRefreshing(true);
        try {
            await refreshUser();
            await fetchUserProfile();
            toast.success('Profile updated successfully!');
        } catch (error) {
            toast.error('Failed to refresh profile data');
        } finally {
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchUserProfile();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <RefreshCw className="h-8 w-8 animate-spin text-gray-500" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen p-4">
                <h2 className="text-xl font-semibold text-gray-800">{error}</h2>
                <Button onClick={fetchUserProfile} className="mt-4">
                    Retry
                </Button>
            </div>
        );
    }

    if (!userData) {
        return (
            <div className="min-h-screen text-center flex flex-col items-center justify-center">
                <p className="text-gray-600">No profile data found.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <main className="max-w-6xl mx-auto px-6 py-8">
                <div className="flex items-center justify-between mb-6">
                    <Button variant="ghost" onClick={() => window.history.back()} className="text-gray-700 hover:text-gray-900 p-2 h-auto font-medium hover:bg-gray-100 rounded-lg border border-gray-200 hover:border-gray-300">
                        <ArrowLeft className="h-4 w-4 mr-2 text-gray-600" /> Back
                    </Button>
                    <Button 
                        onClick={handleRefreshUser} 
                        disabled={refreshing}
                        variant="outline" 
                        className="text-gray-700 hover:text-gray-900 p-2 h-auto font-medium hover:bg-gray-100 rounded-lg border border-gray-200 hover:border-gray-300"
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 text-gray-600 ${refreshing ? 'animate-spin' : ''}`} /> 
                        {refreshing ? 'Refreshing...' : 'Refresh Status'}
                    </Button>
                </div>

                <h1 className="text-3xl font-bold text-gray-900 mb-6">Your Profile</h1>
                
                <div className="space-y-12">
                    {/* Section 1: User Info & KYC Status */}
                    <ProfileHeader user={userData} />

                    {/* Section 2: Account Settings */}
                    <AccountSettings />

                    {/* Section 3: Transaction History */}
                    <TransactionHistory transactions={userData.recentTransactions} />

                    {/* Section 4: Bank Accounts */}
                    <BankAccountManager bankAccounts={userData.bankAccounts} />
                </div>
            </main>
            <Footer />
        </div>
    );
};

export default ProfilePage;
