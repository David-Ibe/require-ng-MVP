import React, { useMemo } from 'react';
import { formatBalance } from '@/utils/formatBalance';
import { Wallet, DollarSign, Bitcoin, TrendingUp } from 'lucide-react';
import BigNumber from 'bignumber.js';
import { Button } from '@/components/ui/Button';
import { useNavigate } from 'react-router-dom';

interface Wallet {
    id: string;
    currency?: string;
    cryptoType?: string;
    balance: string;
    valueInNgn?: string;
    walletType?: string;
    wallet_type?: string;
}

interface WalletSummaryProps {
    wallets: Wallet[];
}

const WalletSummary: React.FC<WalletSummaryProps> = ({ wallets = [] }) => {
    const navigate = useNavigate();

    const totalPortfolioValue = useMemo(() => {
        // This calculation should ideally be done on the backend
        // For the sake of this example, we'll assume the wallets array
        // contains a `valueInNgn` field for each crypto wallet.
        const total = wallets.reduce((sum, wallet) => {
            if (wallet.currency === 'NGN' || wallet.cryptoType === 'NGN') {
                return sum.plus(new BigNumber(wallet.balance || 0));
            }
            if (wallet.valueInNgn) {
                return sum.plus(new BigNumber(wallet.valueInNgn));
            }
            return sum;
        }, new BigNumber(0));

        return total;
    }, [wallets]);

    const ngnWallet = wallets.find(w => w.currency === 'NGN' || w.cryptoType === 'NGN');
    const cryptoWallets = wallets.filter(w => 
        (w.walletType === 'crypto' || w.wallet_type === 'crypto') && 
        w.currency !== 'NGN' && w.cryptoType !== 'NGN'
    );

    const getCryptoIcon = (cryptoType: string) => {
        switch (cryptoType?.toUpperCase()) {
            case 'BTC':
                return <Bitcoin className="h-6 w-6 text-orange-600" />;
            case 'ETH':
                return <TrendingUp className="h-6 w-6 text-blue-600" />;
            case 'BNB':
                return <TrendingUp className="h-6 w-6 text-yellow-600" />;
            case 'LTC':
                return <Bitcoin className="h-6 w-6 text-gray-600" />;
            case 'USDT':
                return <DollarSign className="h-6 w-6 text-green-600" />;
            case 'SOL':
                return <Bitcoin className="h-6 w-6 text-purple-600" />;
            case 'XRP':
                return <Bitcoin className="h-6 w-6 text-indigo-600" />;
            default:
                return <Bitcoin className="h-6 w-6 text-purple-600" />;
        }
    };

    return (
        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Your Wallets</h2>
                <div className="flex gap-2">
                    <Button 
                        size="sm" 
                        onClick={() => navigate('/deposit-crypto')}
                        variant="outline"
                    >
                        Deposit
                    </Button>
                    <Button 
                        size="sm" 
                        onClick={() => navigate('/send-crypto')}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        Send
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Total Portfolio Card */}
                <div className="flex items-center space-x-4 p-5 bg-gray-100 rounded-lg border border-gray-200">
                    <div className="p-3 bg-gray-200 rounded-full">
                        <Wallet className="h-6 w-6 text-gray-600" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-600">Total Portfolio Value</p>
                        <p className="text-lg font-bold text-gray-900">
                            ₦{totalPortfolioValue.toFormat(2)}
                        </p>
                    </div>
                </div>

                {/* NGN Wallet Card */}
                <div className="flex items-center space-x-4 p-5 bg-green-50 rounded-lg border border-green-200">
                    <div className="p-3 bg-green-100 rounded-full">
                        <DollarSign className="h-6 w-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-medium text-green-700">NGN Wallet</p>
                        <p className="text-lg font-bold text-green-900">
                            ₦{formatBalance(Number(ngnWallet?.balance || 0), 'NGN')}
                        </p>
                        <Button 
                            size="sm" 
                            className="mt-2 bg-green-600 hover:bg-green-700 text-white"
                            onClick={() => navigate('/sell-crypto')}
                        >
                            Withdraw
                        </Button>
                    </div>
                </div>
                
                {/* Crypto Wallet Cards */}
                {cryptoWallets.slice(0, 4).map(wallet => (
                    <div key={wallet.id || wallet.cryptoType} className="flex items-center space-x-4 p-5 bg-purple-50 rounded-lg border border-purple-200">
                        <div className="p-3 bg-purple-100 rounded-full">
                            {getCryptoIcon(wallet.cryptoType || wallet.currency || '')}
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-medium text-purple-700">
                                {wallet.cryptoType || wallet.currency} Wallet
                            </p>
                            <p className="text-lg font-bold text-purple-900">
                                {formatBalance(Number(wallet.balance || 0), wallet.cryptoType || wallet.currency || '')}
                            </p>
                            {wallet.valueInNgn && (
                                <p className="text-xs text-purple-600 mt-0.5">
                                    ≈ ₦{new BigNumber(wallet.valueInNgn).toFormat(2)} NGN
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {cryptoWallets.length > 4 && (
                <div className="mt-4 text-center">
                    <Button 
                        variant="outline" 
                        onClick={() => navigate('/wallets')}
                        size="sm"
                    >
                        View All {cryptoWallets.length} Wallets
                    </Button>
                </div>
            )}
        </section>
    );
};

export default WalletSummary;
