import React from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { 
    ArrowUpRight, 
    ArrowDownLeft, 
    ArrowRightLeft,
    Eye,
    CheckCircle,
    Clock,
    XCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Transaction {
    id: string;
    type: string;
    amount: string;
    currency: string;
    status: string;
    created_at: string;
    createdAt?: string;
    reference?: string;
    transaction_id?: string;
}

interface TransactionHistoryProps {
    transactions: Transaction[];
}

const TransactionHistory: React.FC<TransactionHistoryProps> = ({ transactions = [] }) => {
    const navigate = useNavigate();

    const getTransactionIcon = (type: string) => {
        switch (type?.toLowerCase()) {
            case 'send':
            case 'withdrawal':
                return <ArrowUpRight className="h-4 w-4 text-red-500" />;
            case 'receive':
            case 'deposit':
                return <ArrowDownLeft className="h-4 w-4 text-green-500" />;
            case 'swap':
            case 'exchange':
            case 'sell':
            case 'buy':
                return <ArrowRightLeft className="h-4 w-4 text-blue-500" />;
            default:
                return <ArrowRightLeft className="h-4 w-4 text-gray-500" />;
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'completed':
            case 'success':
                return (
                    <Badge className="bg-green-100 text-green-800 border-0">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Completed
                    </Badge>
                );
            case 'pending':
                return (
                    <Badge className="bg-yellow-100 text-yellow-800 border-0">
                        <Clock className="h-3 w-3 mr-1" />
                        Pending
                    </Badge>
                );
            case 'failed':
            case 'error':
                return (
                    <Badge className="bg-red-100 text-red-800 border-0">
                        <XCircle className="h-3 w-3 mr-1" />
                        Failed
                    </Badge>
                );
            default:
                return (
                    <Badge className="bg-gray-100 text-gray-800 border-0">
                        {status || 'Unknown'}
                    </Badge>
                );
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatAmount = (amount: string, currency: string) => {
        const numAmount = parseFloat(amount);
        if (currency === 'NGN') {
            return `₦${numAmount.toLocaleString()}`;
        }
        return `${numAmount.toFixed(6)} ${currency}`;
    };

    return (
        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Recent Transactions</h2>
                <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => navigate('/transactions')}
                    className="flex items-center space-x-2"
                >
                    <Eye className="h-4 w-4" />
                    <span>View All</span>
                </Button>
            </div>

            {transactions.length === 0 ? (
                <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ArrowRightLeft className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Transactions Yet</h3>
                    <p className="text-gray-600 mb-4">Your transaction history will appear here once you start using the platform.</p>
                    <Button onClick={() => navigate('/deposit-crypto')}>
                        Make Your First Transaction
                    </Button>
                </div>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="text-left p-3 text-sm font-medium text-gray-600">Type</th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-600">Amount</th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-600">Status</th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-600">Date</th>
                                    <th className="text-left p-3 text-sm font-medium text-gray-600">Reference</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {transactions.slice(0, 10).map((transaction) => (
                                    <tr key={transaction.id} className="hover:bg-gray-50">
                                        <td className="p-3">
                                            <div className="flex items-center space-x-2">
                                                {getTransactionIcon(transaction.type)}
                                                <span className="text-sm font-medium text-gray-900 capitalize">
                                                    {transaction.type}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="p-3">
                                            <span className="text-sm font-semibold text-gray-900">
                                                {formatAmount(transaction.amount, transaction.currency)}
                                            </span>
                                        </td>
                                        <td className="p-3">
                                            {getStatusBadge(transaction.status)}
                                        </td>
                                        <td className="p-3">
                                            <span className="text-sm text-gray-600">
                                                {formatDate(transaction.created_at || transaction.createdAt || Date.now().toString())}
                                            </span>
                                        </td>
                                        <td className="p-3">
                                            <span className="text-sm text-gray-500 font-mono">
                                                {transaction.reference || transaction.transaction_id || transaction.id}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    
                    {transactions.length > 10 && (
                        <div className="mt-4 text-center">
                            <p className="text-sm text-gray-600 mb-2">
                                Showing 10 of {transactions.length} transactions
                            </p>
                            <Button 
                                variant="outline" 
                                onClick={() => navigate('/transactions')}
                                size="sm"
                            >
                                View All Transactions
                            </Button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
};

export default TransactionHistory;
