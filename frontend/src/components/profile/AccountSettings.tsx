import React from 'react';
import { Button } from '@/components/ui/Button';
import { 
    User, 
    Shield, 
    Settings, 
    Key, 
    Smartphone,
    ChevronRight,
    CheckCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AccountSettings: React.FC = () => {
    const navigate = useNavigate();

    const settingsItems = [
        {
            id: 'profile',
            title: 'Edit Profile',
            description: 'Update your personal information',
            icon: <User className="h-5 w-5" />,
            color: 'bg-blue-500',
            route: '/edit-profile',
            status: 'active'
        },
        {
            id: 'password',
            title: 'Change Password',
            description: 'Update your account password',
            icon: <Key className="h-5 w-5" />,
            color: 'bg-orange-500',
            route: '/change-password',
            status: 'active'
        },
        {
            id: '2fa',
            title: 'Two-Factor Authentication',
            description: 'Secure your account with 2FA',
            icon: <Smartphone className="h-5 w-5" />,
            color: 'bg-green-500',
            route: '/security',
            status: 'pending'
        },
        {
            id: 'security',
            title: 'Security Settings',
            description: 'Manage login sessions and security',
            icon: <Shield className="h-5 w-5" />,
            color: 'bg-red-500',
            route: '/security',
            status: 'active'
        },
        {
            id: 'preferences',
            title: 'Preferences',
            description: 'Notification and language settings',
            icon: <Settings className="h-5 w-5" />,
            color: 'bg-purple-500',
            route: '/preferences',
            status: 'active'
        }
    ];

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'active':
                return (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Active
                    </span>
                );
            case 'pending':
                return (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        Pending
                    </span>
                );
            default:
                return null;
        }
    };

    return (
        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Settings</h2>
            
            <div className="space-y-3">
                {settingsItems.map((item) => (
                    <div 
                        key={item.id}
                        className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => navigate(item.route)}
                    >
                        <div className="flex items-center space-x-4">
                            <div className={`w-10 h-10 ${item.color} rounded-full flex items-center justify-center text-white`}>
                                {item.icon}
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">{item.title}</h3>
                                <p className="text-sm text-gray-600">{item.description}</p>
                            </div>
                        </div>
                        
                        <div className="flex items-center space-x-3">
                            {getStatusBadge(item.status)}
                            <ChevronRight className="h-4 w-4 text-gray-400" />
                        </div>
                    </div>
                ))}
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-3">
                    <Shield className="h-5 w-5 text-blue-600" />
                    <div>
                        <h4 className="font-semibold text-blue-900">Security Tip</h4>
                        <p className="text-sm text-blue-700">
                            Enable two-factor authentication to add an extra layer of security to your account.
                        </p>
                    </div>
                </div>
                <Button 
                    size="sm" 
                    className="mt-3 bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => navigate('/security')}
                >
                    Secure My Account
                </Button>
            </div>
        </section>
    );
};

export default AccountSettings;
