import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { 
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Eye,
  EyeOff,
  RefreshCw
} from 'lucide-react';
import { formatBalance, formatUSDValue } from '@/utils/formatBalance';

interface WalletData {
  id: number;
  currency: string;
  walletType: string;
  availableBalance: number;
  pendingBalance: number;
  totalBalance: number;
  walletAddress?: string;
  status: string;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

interface MyWalletsProps {
  wallets: WalletData[];
  showBalance: boolean;
  onToggleBalance: () => void;
  onCreateWallets: () => void;
  loading?: boolean;
}

const getCurrencyIcon = (currency: string) => {
  const icons: { [key: string]: string } = {
    'NGN': '₦',
    'USDT': '₮',
    'BTC': '₿',
    'ETH': 'Ξ',
    'BNB': 'B',
    'ADA': '₳',
    'SOL': '◎',
    'DOT': '●',
    'USD': '$'
  };
  return icons[currency] || currency;
};

const getCurrencyColor = (currency: string) => {
  const colors: { [key: string]: string } = {
    'NGN': 'bg-green-500',
    'USDT': 'bg-emerald-500', 
    'BTC': 'bg-orange-500',
    'ETH': 'bg-blue-500',
    'BNB': 'bg-yellow-500',
    'ADA': 'bg-blue-600',
    'SOL': 'bg-purple-500',
    'DOT': 'bg-pink-500',
    'USD': 'bg-green-600'
  };
  return colors[currency] || 'bg-gray-500';
};

const getCurrencyName = (currency: string) => {
  const names: { [key: string]: string } = {
    'NGN': 'Nigerian Naira',
    'USDT': 'USDT',
    'BTC': 'Bitcoin',
    'ETH': 'Ethereum',
    'BNB': 'Binance Coin',
    'ADA': 'Cardano',
    'SOL': 'Solana',
    'DOT': 'Polkadot',
    'USD': 'US Dollar'
  };
  return names[currency] || currency;
};

// formatBalance is now imported from utils

const MyWallets: React.FC<MyWalletsProps> = ({ 
  wallets, 
  showBalance, 
  onToggleBalance, 
  onCreateWallets,
  loading = false 
}) => {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-gray-700" />
          <h2 className="text-lg font-semibold text-gray-900">My Wallets</h2>
          <span className="text-sm text-gray-500 ml-2">
            ({wallets.length} {wallets.length === 1 ? 'wallet' : 'wallets'})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={onToggleBalance}
            variant="ghost"
            size="sm"
            className="text-gray-600 hover:text-gray-900"
          >
            {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {wallets.length === 0 && loading && (
        <Card className="border-dashed border-gray-300">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Setting up your wallets</h3>
            <p className="text-gray-500 text-center">
              Creating your cryptocurrency wallets automatically...
            </p>
          </CardContent>
        </Card>
      )}

      {/* Empty State (shouldn't normally happen since wallets are auto-created) */}
      {wallets.length === 0 && !loading && (
        <Card className="border-dashed border-gray-300">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Wallet className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Wallets loading...</h3>
            <p className="text-gray-500 text-center">
              Your wallets will appear here automatically
            </p>
          </CardContent>
        </Card>
      )}

      {/* Wallet Grid */}
      {wallets.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {wallets.map((wallet) => (
            <Card 
              key={wallet.id} 
              className="hover:shadow-md transition-shadow duration-200 border border-gray-200"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full ${getCurrencyColor(wallet.currency)} flex items-center justify-center text-white font-bold text-sm`}>
                      {getCurrencyIcon(wallet.currency)}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {getCurrencyName(wallet.currency)}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {wallet.currency}
                      </p>
                    </div>
                  </div>
                  {wallet.isPrimary && (
                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                      Primary
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Available Balance</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {showBalance ? formatBalance(wallet.balance, wallet.currency) : '***'}
                    </p>
                  </div>

                  {(wallet.pendingBalance ?? 0) > 0 && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Pending</p>
                      <p className="text-sm text-orange-600">
                        {showBalance ? formatBalance(wallet.pendingBalance ?? 0, wallet.currency) : '***'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Mock performance indicator */}
                <div className="flex items-center gap-1 mt-3 pt-3 border-t border-gray-100">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span className="text-xs text-green-600">+0.01%</span>
                  <span className="text-xs text-gray-400 ml-auto">24h</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* See All Button */}
      {wallets.length > 0 && (
        <div className="text-center pt-2">
          <Button 
            variant="ghost" 
            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
          >
            See All Wallets
          </Button>
        </div>
      )}
    </div>
  );
};

export default MyWallets;
