import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { 
  Activity, 
  ArrowDownRight, 
  ArrowUpRight, 
  Repeat, 
  RefreshCw, 
  Search,
  Filter,
  Download,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import api, { walletAPI, transactionsAPI } from '@/services/api';
import { useScrollToTop } from '@/hooks';
import { toast } from 'sonner';

const Transactions = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [showDetails, setShowDetails] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useScrollToTop();

  useEffect(() => {
    const init = async () => {
      if (!user?.id) return;
      setLoading(true);
      try {
        const response = await transactionsAPI.getMyTransactions(100);
        if (response.data?.success && Array.isArray(response.data.transactions)) {
          setTransactions(response.data.transactions);
        }
      } catch (error) {
        console.error('Error loading transactions:', error);
        toast.error('Failed to load transactions');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user]);

  const refreshTransactions = async () => {
    setRefreshing(true);
    try {
      const response = await transactionsAPI.getMyTransactions(100);
      if (response.data?.success && Array.isArray(response.data.transactions)) {
        setTransactions(response.data.transactions);
        toast.success('Transactions refreshed successfully');
      }
    } catch (error) {
      console.error('Error refreshing transactions:', error);
      toast.error('Failed to refresh transactions');
    } finally {
      setRefreshing(false);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'send': return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      case 'receive': return <ArrowDownRight className="h-4 w-4 text-green-500" />;
      case 'swap': return <Repeat className="h-4 w-4 text-blue-500" />;
      case 'deposit': return <ArrowDownRight className="h-4 w-4 text-green-500" />;
      case 'withdrawal': return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatAmount = (amount: number, currency: string) => {
    if (currency === 'NGN') return `₦${amount.toLocaleString()}`;
    if (currency === 'USD') return `$${amount.toLocaleString()}`;
    if (currency === 'USDT') return `${amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} USDT`;
    if (currency === 'ETH') return `${amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} ETH`;
    if (currency === 'BTC') return `${amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} BTC`;
    return `${amount.toLocaleString()} ${currency}`;
  };

  const formatDate = (d: string | number | Date) => {
    const date = new Date(d);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTransactionDescription = (transaction: any) => {
    switch (transaction.type) {
      case 'send':
        return `Sent ${transaction.currency} to ${transaction.recipient_address ? transaction.recipient_address.slice(0, 8) + '...' + transaction.recipient_address.slice(-6) : 'Unknown'}`;
      case 'receive':
        return `Received ${transaction.currency} from ${transaction.sender_address ? transaction.sender_address.slice(0, 8) + '...' + transaction.sender_address.slice(-6) : 'Unknown'}`;
      case 'swap':
        return `Swapped ${transaction.amount} ${transaction.currency} → ${transaction.swap_result} ${transaction.swap_to_currency}`;
      case 'deposit':
        return `Deposited ${transaction.currency}`;
      case 'withdrawal':
        return `Withdrew ${transaction.currency}`;
      default:
        return `${transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)} ${transaction.currency}`;
    }
  };

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = 
      transaction.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.currency?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.recipient_address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.sender_address?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || transaction.status === statusFilter;
    const matchesType = typeFilter === 'all' || transaction.type === typeFilter;
    const createdAt = transaction.created_at ? new Date(transaction.created_at) : null;
    const afterStart = !startDate || (createdAt && createdAt >= new Date(startDate));
    const beforeEnd = !endDate || (createdAt && createdAt <= new Date(endDate + 'T23:59:59'));

    return matchesSearch && matchesStatus && matchesType && afterStart && beforeEnd;
  });

  const total = filteredTransactions.length;
  const startIdx = page * pageSize;
  const endIdx = Math.min(startIdx + pageSize, total);
  const paginated = filteredTransactions.slice(startIdx, endIdx);

  const exportTransactions = () => {
    const csvContent = [
      ['Date', 'Type', 'Amount', 'Currency', 'Status', 'Description', 'Transaction Hash'],
      ...filteredTransactions.map(tx => [
        formatDate(tx.created_at),
        tx.type,
        tx.amount,
        tx.currency,
        tx.status,
        getTransactionDescription(tx),
        tx.transaction_hash || 'N/A'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Transactions exported successfully');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <Card className="bg-white border-0 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Transaction History
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  onClick={refreshTransactions}
                  disabled={refreshing}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Button
                  onClick={exportTransactions}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export
                </Button>
                <Button
                  onClick={() => setShowDetails(!showDetails)}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  {showDetails ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {showDetails ? 'Hide' : 'Show'} Details
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="mb-6 space-y-4">
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  <option value="all">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                >
                  <option value="all">All Types</option>
                  <option value="send">Send</option>
                  <option value="receive">Receive</option>
                  <option value="swap">Swap</option>
                  <option value="deposit">Deposit</option>
                  <option value="withdrawal">Withdrawal</option>
                </select>
                <div className="flex items-center gap-2">
                  <div className="text-xs text-gray-600">From</div>
                  <Input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(0); }} className="px-2 py-2 text-sm" />
                  <div className="text-xs text-gray-600">To</div>
                  <Input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(0); }} className="px-2 py-2 text-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between text-sm text-gray-600">
                <div>
                  Showing {total === 0 ? 0 : (startIdx + 1)}–{endIdx} of {total} transactions
                </div>
                <div className="flex items-center gap-2">
                  <span>Per page</span>
                  <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(0); }}
                    className="px-2 py-1 border border-gray-300 rounded-md text-xs"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-gray-600">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Loading transactions...
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="text-center py-16 text-gray-500">
                <Activity className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">
                  {transactions.length === 0 ? 'No transactions yet' : 'No transactions match your filters'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {paginated.map((tx) => (
                  <div key={tx.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getIcon(tx.type)}
                        <div>
                          <div className="font-medium text-sm text-gray-900">
                            {getTransactionDescription(tx)}
                          </div>
                          <div className="text-xs text-gray-600">
                            {formatDate(tx.created_at)}
                          </div>
                          {showDetails && (
                            <div className="mt-2 space-y-1 text-xs text-gray-500">
                              <div>ID: {tx.id}</div>
                              {tx.transaction_hash && (
                                <div>Hash: {tx.transaction_hash.slice(0, 16)}...{tx.transaction_hash.slice(-16)}</div>
                              )}
                              {tx.recipient_address && (
                                <div>To: {tx.recipient_address.slice(0, 16)}...{tx.recipient_address.slice(-16)}</div>
                              )}
                              {tx.sender_address && (
                                <div>From: {tx.sender_address.slice(0, 16)}...{tx.sender_address.slice(-16)}</div>
                              )}
                              {tx.swap_rate && (
                                <div>Rate: 1 {tx.currency} = {tx.swap_rate} {tx.swap_to_currency}</div>
                              )}
                              {tx.swap_fee && (
                                <div>Fee: {formatAmount(parseFloat(tx.swap_fee), tx.currency)}</div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-sm text-gray-900">
                          {formatAmount(parseFloat(tx.amount), tx.currency)}
                        </div>
                        {tx.swap_result && tx.type === 'swap' && (
                          <div className="text-xs text-gray-600">
                            → {formatAmount(parseFloat(tx.swap_result), tx.swap_to_currency)}
                          </div>
                        )}
                        <Badge 
                          variant="secondary" 
                          className={`text-xs mt-1 ${getStatusColor(tx.status)}`}
                        >
                          {tx.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {/* Pagination Controls */}
            <div className="flex items-center justify-between pt-6">
              <div className="text-xs text-gray-500">
                Page {total === 0 ? 0 : page + 1} of {Math.max(1, Math.ceil(total / pageSize))}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
                  Prev
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => (endIdx < total ? p + 1 : p))} disabled={endIdx >= total}>
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default Transactions;


