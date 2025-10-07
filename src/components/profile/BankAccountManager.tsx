import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { 
    Building2, 
    Plus, 
    Trash2, 
    Shield,
    CheckCircle,
    AlertCircle,
    Eye,
    EyeOff
} from 'lucide-react';
import { toast } from 'sonner';

interface BankAccount {
    id: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    isVerified: boolean;
    isDefault?: boolean;
}

interface BankAccountManagerProps {
    bankAccounts: BankAccount[];
}

const BankAccountManager: React.FC<BankAccountManagerProps> = ({ bankAccounts = [] }) => {
    const [showAccountNumbers, setShowAccountNumbers] = useState(false);

    const handleAddAccount = () => {
        // Navigate to add bank account page
        toast.info('Navigate to add bank account page');
    };

    const handleDeleteAccount = (accountId: string) => {
        // Implement delete functionality
        toast.info(`Delete account ${accountId}`);
    };

    const handleSetDefault = (accountId: string) => {
        // Implement set default functionality
        toast.info(`Set account ${accountId} as default`);
    };

    const maskAccountNumber = (accountNumber: string) => {
        if (accountNumber.length <= 4) return accountNumber;
        return '*'.repeat(accountNumber.length - 4) + accountNumber.slice(-4);
    };

    return (
        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Bank Account Management</h2>
                <div className="flex items-center space-x-2">
                    <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => setShowAccountNumbers(!showAccountNumbers)}
                        className="flex items-center space-x-1"
                    >
                        {showAccountNumbers ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        <span>{showAccountNumbers ? 'Hide' : 'Show'} Numbers</span>
                    </Button>
                    <Button 
                        size="sm" 
                        onClick={handleAddAccount}
                        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center space-x-1"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Add Account</span>
                    </Button>
                </div>
            </div>

            {bankAccounts.length === 0 ? (
                <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Building2 className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Bank Accounts</h3>
                    <p className="text-gray-600 mb-4">
                        Add a bank account to enable easy withdrawals and deposits.
                    </p>
                    <Button onClick={handleAddAccount}>
                        Add Your First Bank Account
                    </Button>
                </div>
            ) : (
                <div className="space-y-4">
                    {bankAccounts.map((account) => (
                        <div 
                            key={account.id}
                            className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4">
                                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                        <Building2 className="h-6 w-6 text-blue-600" />
                                    </div>
                                    <div>
                                        <div className="flex items-center space-x-2">
                                            <h4 className="font-semibold text-gray-900">{account.bankName}</h4>
                                            {account.isDefault && (
                                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                    Default
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-gray-600">{account.accountName}</p>
                                        <p className="text-sm font-mono text-gray-500">
                                            {showAccountNumbers ? account.accountNumber : maskAccountNumber(account.accountNumber)}
                                        </p>
                                    </div>
                                </div>
                                
                                <div className="flex items-center space-x-3">
                                    {account.isVerified ? (
                                        <div className="flex items-center space-x-1 text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span className="text-sm font-medium">Verified</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center space-x-1 text-yellow-600">
                                            <AlertCircle className="h-4 w-4" />
                                            <span className="text-sm font-medium">Pending</span>
                                        </div>
                                    )}
                                    
                                    <div className="flex items-center space-x-1">
                                        {!account.isDefault && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => handleSetDefault(account.id)}
                                            >
                                                Set Default
                                            </Button>
                                        )}
                                        <Button 
                                            size="sm" 
                                            variant="outline"
                                            onClick={() => handleDeleteAccount(account.id)}
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Security Notice */}
            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center space-x-3">
                    <Shield className="h-5 w-5 text-yellow-600" />
                    <div>
                        <h4 className="font-semibold text-yellow-900">Security Notice</h4>
                        <p className="text-sm text-yellow-700">
                            All bank account information is encrypted and stored securely. 
                            We never share your banking details with third parties.
                        </p>
                    </div>
                </div>
            </div>

            {/* Verification Process */}
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">Account Verification Process</h4>
                <div className="text-sm text-blue-700 space-y-1">
                    <p>1. Add your bank account details</p>
                    <p>2. We'll send a small test deposit (₦1-₦5) to verify</p>
                    <p>3. Confirm the exact amount received</p>
                    <p>4. Your account will be verified and ready for use</p>
                </div>
            </div>
        </section>
    );
};

export default BankAccountManager;
