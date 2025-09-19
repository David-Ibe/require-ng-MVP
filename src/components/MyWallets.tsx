import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { 
  Wallet,
  Eye,
  EyeOff,
  RefreshCw
} from 'lucide-react';
import { formatBalance, formatUSDValue } from '@/utils/formatBalance';

interface WalletData {
  id: number;
  currency: string;
  cryptoType?: string;
  walletType: string;
  availableBalance: number;
  pendingBalance: number;
  totalBalance: number;
  balance: number;
  walletAddress?: string;
  status: string;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
  usdValue?: number;
  ngnValue?: number;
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
    'USDC': '₵',
    'DAI': '◈',
    'BUSD': '₿',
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
    'USDC': 'bg-blue-400',
    'DAI': 'bg-yellow-400',
    'BUSD': 'bg-yellow-500',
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
    'USDT': 'Tether',
    'USDC': 'USD Coin',
    'DAI': 'Dai',
    'BUSD': 'Binance USD',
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
  // Group wallets by type - NGN first, then other currencies sorted by value
  const ngnWallet = wallets.filter(wallet => wallet.currency === 'NGN');
  
  // All other currencies (native + stable coins) sorted by USD value (highest first)
  const otherCurrencies = wallets
    .filter(wallet => wallet.cryptoType && wallet.currency !== 'NGN')
    .sort((a, b) => {
      const valueA = parseFloat(a.usdValue || 0);
      const valueB = parseFloat(b.usdValue || 0);
      return valueB - valueA; // Highest value first
    });
  
  // Separate into native currencies and stable coins
  const nativeCurrencies = otherCurrencies.filter(wallet => 
    ['BTC', 'ETH', 'BNB', 'TRX', 'XLM', 'XRP', 'SOL'].includes(wallet.cryptoType)
  );
  
  const stableCoins = otherCurrencies.filter(wallet => 
    wallet.cryptoType === 'USDT' || 
    wallet.cryptoType === 'USDC' || 
    wallet.cryptoType === 'DAI' || 
    wallet.cryptoType === 'BUSD'
  );

  const renderWalletGroup = (groupName: string, walletGroup: WalletData[]) => (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-gray-700 uppercase tracking-wide">
        {groupName} ({walletGroup.length})
      </h3>
      <Card className="border border-gray-200">
        <CardContent className="p-0">
          <div className="divide-y divide-gray-100">
            {walletGroup.map((wallet) => (
              <div 
                key={wallet.id} 
                className="p-4 hover:bg-gray-50 transition-colors duration-150"
              >
                <div className="flex items-center justify-between">
                  {/* Asset Info */}
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full ${getCurrencyColor(wallet.cryptoType || wallet.currency)} flex items-center justify-center text-white font-bold text-xs`}>
                      {getCurrencyIcon(wallet.cryptoType || wallet.currency)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900 text-sm">
                          {getCurrencyName(wallet.cryptoType || wallet.currency)}
                        </h3>
                        <span className="text-xs text-gray-500 font-mono">
                          {wallet.cryptoType || wallet.currency}
                        </span>
                        {wallet.currency === 'NGN' && (
                          <span className="bg-blue-100 text-blue-800 text-xs px-1.5 py-0.5 rounded-full">
                            Primary
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Balance Info */}
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">
                      {showBalance ? formatBalance(wallet.balance, wallet.cryptoType || wallet.currency) : '***'}
                    </div>
                    {showBalance && wallet.usdValue && wallet.usdValue > 0 && (
                      <div className="text-xs text-gray-500">
                        ${wallet.usdValue.toFixed(2)} USD
                      </div>
                    )}
                    {showBalance && wallet.ngnValue && wallet.ngnValue > 0 && (
                      <div className="text-xs text-gray-500">
                        ₦{wallet.ngnValue.toLocaleString()}
                      </div>
                    )}
                    {(wallet.pendingBalance ?? 0) > 0 && (
                      <div className="text-xs text-orange-600">
                        {showBalance ? formatBalance(wallet.pendingBalance ?? 0, wallet.cryptoType || wallet.currency) : '***'} pending
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6">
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

      {/* Grouped Wallet Display */}
      {wallets.length > 0 && (
        <div className="space-y-6">
          {/* Nigerian Naira - Primary Currency */}
          {ngnWallet.length > 0 && renderWalletGroup('Primary Currency', ngnWallet)}
          
          {/* Native Currencies */}
          {nativeCurrencies.length > 0 && renderWalletGroup('Native Currencies', nativeCurrencies)}
          
          {/* Stable Coins */}
          {stableCoins.length > 0 && renderWalletGroup('Stable Coins', stableCoins)}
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
