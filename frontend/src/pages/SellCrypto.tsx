import { FEATURE_FLAGS } from '@/config/featureFlags';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, DollarSign, RefreshCw, Wallet, Search, TrendingDown, CheckCircle2 } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import KYCVerificationBanner from '@/components/KYCVerificationBanner';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI, cryptoAPI } from '@/services/api';

// Imports for Financial Precision
import BigNumber from 'bignumber.js';
import { formatBalance } from '@/utils/formatBalance';
import { CRYPTO_CONFIG } from '@/config/crypto';

// -----------------------------------------------------------------------------
// CORE COMPONENT
// -----------------------------------------------------------------------------
const SellCrypto = () => {
    useScrollToTop();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { getCryptoPrice, usdToNgnRate } = useRealTimeRates(); // Get live USD to NGN rate

    const [selectedCryptoSymbol, setSelectedCryptoSymbol] = useState('');
    const [userWallets, setUserWallets] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sellAmount, setSellAmount] = useState('');
    const [sellLoading, setSellLoading] = useState(false);
    const [kycPending, setKycPending] = useState(false);
    const [ngnAmount, setNgnAmount] = useState<BigNumber | null>(null);

    // -----------------------------------------------------------------------------
    // DATA & STATE MANAGEMENT
    // -----------------------------------------------------------------------------

    // Enabled assets (from centralized config + flags)
    const supportedCryptocurrencies = useMemo(() => {
        return Object.values(CRYPTO_CONFIG).filter(crypto => {
            const flagKey = `enable${crypto.symbol}` as keyof typeof FEATURE_FLAGS;
            return FEATURE_FLAGS[flagKey];
        });
    }, []);

    // Filtered cryptocurrencies based on search
    const filteredCryptocurrencies = useMemo(() => {
        return supportedCryptocurrencies.filter(crypto =>
            crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [supportedCryptocurrencies, searchTerm]);

    // Get selected crypto config and wallet data
    const selectedCryptoConfig = useMemo(() => {
        return supportedCryptocurrencies.find(c => c.symbol === selectedCryptoSymbol);
    }, [selectedCryptoSymbol, supportedCryptocurrencies]);

    const selectedWallet = useMemo(() => {
        const normalize = (v?: string) => {
            if (!v) return '';
            const s = String(v).toUpperCase();
            if (s.startsWith('USDT')) return 'USDT';
            return s;
        };
        const target = normalize(selectedCryptoSymbol);
        return userWallets.find(w => normalize(w.cryptoType) === target || normalize(w.currency) === target);
    }, [userWallets, selectedCryptoSymbol]);

    const ngnWallet = useMemo(() => {
        return userWallets.find(wallet => wallet.currency === 'NGN');
    }, [userWallets]);

    // Use a memoized function to calculate the NGN value to avoid re-calculation
    const calculateNgnValue = useCallback((amount: string | number) => {
        const amountBN = new BigNumber(amount || 0);
        const cryptoPrice = new BigNumber(getCryptoPrice(selectedCryptoSymbol) || 0);
        const ngnRate = new BigNumber(usdToNgnRate || 0);
        
        // This is a temporary client-side calculation. The final amount MUST come from the backend.
        const grossNgnValue = amountBN.multipliedBy(cryptoPrice).multipliedBy(ngnRate);
        // Fee calculation should come from backend configuration
        const platformFee = grossNgnValue.multipliedBy(0.005);
        const netNgnAmount = grossNgnValue.minus(platformFee);

        return netNgnAmount.isGreaterThan(0) ? netNgnAmount : new BigNumber(0);
    }, [selectedCryptoSymbol, getCryptoPrice, usdToNgnRate]);

    useEffect(() => {
        if (sellAmount) {
            setNgnAmount(calculateNgnValue(sellAmount));
        } else {
            setNgnAmount(null);
        }
    }, [sellAmount, calculateNgnValue]);
    
    // -----------------------------------------------------------------------------
    // ASYNCHRONOUS DATA FETCHING
    // -----------------------------------------------------------------------------

    const loadUserWallets = useCallback(async () => {
        try {
            setLoading(true);
            const response = await walletAPI.getMe();
            if (response.data?.data?.wallets) { // Access nested data correctly
                setUserWallets(response.data.data.wallets);
            }
        } catch (error) {
            console.error('❌ Error loading wallets:', error);
            toast.error('Failed to load wallets');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            loadUserWallets();
        }
    }, [user, loadUserWallets]);

    // -----------------------------------------------------------------------------
    // TRANSACTION LOGIC
    // -----------------------------------------------------------------------------

    const handleSellCrypto = async () => {
        const amountBN = new BigNumber(sellAmount || 0);
        const availableBalanceBN = new BigNumber(selectedWallet?.balance || 0);
        
        if (amountBN.isLessThanOrEqualTo(0)) {
            toast.error('Please enter a valid amount to sell.');
            return;
        }

        if (amountBN.isGreaterThan(availableBalanceBN)) {
            toast.error(`Insufficient balance. Available: ${formatBalance(Number(availableBalanceBN.toString()), selectedCryptoSymbol)}`);
            return;
        }
        
        try {
            setSellLoading(true);
            
            // Send the amount as a string to the backend to prevent precision loss
            const response = await cryptoAPI.sell({
                currency: selectedCryptoSymbol,
                amount: amountBN.toString(),
                network: (selectedCryptoConfig?.network || '').toString().toLowerCase(),
                bankAccount: { type: 'ngn_wallet' }
            });
            
            if (response.data?.success) {
                // The backend should return the final, confirmed amounts
                const { ngnAmountReceived, platformFee, transaction } = response.data;
                
                toast.success(
                    `Successfully converted ${formatBalance(Number(amountBN.toString()), selectedCryptoSymbol)} to ₦${new BigNumber(ngnAmountReceived).toFormat(2)}! (Fee: ₦${new BigNumber(platformFee).toFormat(2)})`
                );
                setSellAmount('');
                await loadUserWallets();
            } else {
                toast.error(response.data?.message || 'Transaction failed. Please try again.');
            }
            
        } catch (error) {
            console.error('❌ Error selling crypto:', error);
            const anyErr: any = error as any;
            const status = anyErr?.response?.status;
            const data = anyErr?.response?.data;
            if (status === 403) {
                if (data?.code === 'KYC_PENDING') {
                    toast.error(data?.message || 'KYC verification pending. Please complete verification.');
                    setKycPending(true);
                } else {
                    toast.error('You do not have permission to perform this action.');
                }
            } else {
                toast.error('Failed to sell crypto. Please try again later.');
            }
        } finally {
            setSellLoading(false);
        }
    };

    const handleMaxAmount = () => {
        if (selectedWallet) {
            const balanceBN = new BigNumber(selectedWallet.balance || 0);
            setSellAmount(balanceBN.toString());
        }
    };

    // -----------------------------------------------------------------------------
    // RENDER LOGIC
    // -----------------------------------------------------------------------------

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <main className="max-w-6xl mx-auto px-6 py-8">
                {/* Header Section */}
                <div className="mb-8">
                    <Button variant="outline" onClick={() => navigate(-1)} className="mb-6 p-2 h-auto font-semibold rounded-lg border border-gray-400 text-gray-900 hover:text-blue-800 hover:border-blue-500 hover:bg-blue-50">
                        <ArrowLeft className="h-4 w-4 mr-2 text-gray-800" /> Back
                    </Button>
                    <div className="mb-6">
                        <h1 className="text-2xl font-semibold text-gray-900 mb-2">Sell Crypto</h1>
                        <p className="text-gray-600">Convert cryptocurrency to Nigerian Naira (₦)</p>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* KYC Verification Banner */}
                    <div className="lg:col-span-2">
                        <KYCVerificationBanner variant="transaction" />
                    </div>
                    {/* Asset Selection */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Asset to Sell</h2>
                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input placeholder="Search assets..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-gray-50 border-gray-200 focus:border-red-500 focus:ring-1 focus:ring-red-500 text-gray-900 placeholder:text-gray-500" />
                        </div>
                        <div className="space-y-1 max-h-96 overflow-y-auto">
                            {loading ? (
                                <div className="flex items-center justify-center py-8">
                                    <RefreshCw className="h-5 w-5 animate-spin text-gray-400" />
                                </div>
                            ) : (
                                filteredCryptocurrencies.map((crypto) => {
                                    const normalize = (v?: string) => {
                                        if (!v) return '';
                                        const s = String(v).toUpperCase();
                                        if (s.startsWith('USDT')) return 'USDT';
                                        return s;
                                    };
                                    const userWallet = userWallets.find(w => normalize(w.cryptoType) === crypto.symbol || normalize(w.currency) === crypto.symbol);
                                    const balance = new BigNumber(userWallet?.balance || 0);
                                    const isSelected = selectedCryptoSymbol === crypto.symbol;

                                    return (
                                        <div key={crypto.symbol} onClick={() => setSelectedCryptoSymbol(crypto.symbol)} className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all duration-200 ${isSelected ? 'bg-red-50 border border-red-300 shadow-sm' : 'hover:bg-gray-50 border border-gray-200 hover:border-gray-300'} ${balance.isZero() ? 'opacity-50' : ''}`}>
                                            <div className="flex items-center space-x-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border border-gray-200">
                                                    <span className="text-sm font-bold text-gray-700">{crypto.symbol.slice(0, 2)}</span>
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-900">{crypto.symbol}</div>
                                                    <div className="text-sm text-gray-500">{crypto.name}</div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                {balance.isZero() ? (
                                                    <div className="text-xs text-gray-400">No balance</div>
                                                ) : (
                                                    <div className="text-sm text-gray-900 font-medium">
                                                        {formatBalance(Number(balance.toString()), crypto.symbol)}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Sell Details */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Sell Details</h2>
                        {selectedCryptoSymbol && selectedWallet && new BigNumber(selectedWallet.balance || 0).isGreaterThan(0) ? (
                            <div className="space-y-4">
                                {/* Available Balance */}
                                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-red-700">Available to Sell</span>
                                        <span className="text-sm font-semibold text-red-900">
                                            {formatBalance(selectedWallet.balance, selectedCryptoSymbol)}
                                        </span>
                                    </div>
                                    <div className="text-xs text-red-600 mt-1">
                                        Current price: ${(getCryptoPrice(selectedCryptoSymbol) || 0).toLocaleString()}
                                    </div>
                                </div>

                                {/* Amount to Sell */}
                                <div>
                                    <label className="text-sm font-medium text-gray-900 mb-2 block">Amount to Sell</label>
                                    <div className="relative">
                                        <Input
                                            type="number"
                                            placeholder="0.00"
                                            value={sellAmount}
                                            onChange={(e) => setSellAmount(e.target.value)}
                                            className="bg-gray-50 border-gray-200 focus:border-red-500 focus:ring-1 focus:ring-red-500 text-gray-900 placeholder:text-gray-500 pr-16"
                                            step="0.000001"
                                        />
                                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                                            {selectedCryptoSymbol}
                                        </div>
                                    </div>
                                    {sellAmount && ngnAmount && (
                                        <div className="text-xs text-green-600 mt-1">
                                            ≈ ₦{new BigNumber(ngnAmount).toFormat(2)} NGN
                                        </div>
                                    )}
                                </div>

                                {/* NGN Wallet Info */}
                                {ngnWallet && (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium text-green-700">Your NGN Wallet</span>
                                            <span className="text-sm font-semibold text-green-900">
                                                ₦{formatBalance(ngnWallet.balance, 'NGN')}
                                            </span>
                                        </div>
                                        <div className="text-xs text-green-600 mt-1">
                                            Sold crypto will be added to this wallet
                                        </div>
                                    </div>
                                )}

                                {/* Max Button */}
                                <Button variant="outline" size="sm" onClick={handleMaxAmount} className="text-xs border-red-200 text-red-700 hover:bg-red-50">
                                    Sell Max
                                </Button>

                                {/* Sale Summary */}
                                {sellAmount && ngnAmount && (
                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                        <h3 className="font-semibold text-gray-900 mb-3">Crypto-to-NGN Conversion</h3>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Crypto Amount</span>
                                                <span className="text-gray-900">{sellAmount} {selectedCryptoSymbol}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Estimated Rate</span>
                                                <span className="text-gray-900">₦{(((getCryptoPrice(selectedCryptoSymbol) || 0) * (usdToNgnRate || 0))).toLocaleString()}/{selectedCryptoSymbol}</span>
                                            </div>
                                            <div className="border-t border-gray-200 pt-2 flex justify-between font-semibold">
                                                <span className="text-gray-900">NGN to Receive</span>
                                                <span className="text-green-600">₦{new BigNumber(ngnAmount).toFormat(2)}</span>
                                            </div>
                                            <div className="text-xs text-gray-500 mt-2">
                                                Final payout is confirmed by the backend at execution
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Sell Button */}
                                <Button onClick={handleSellCrypto} disabled={sellLoading || !sellAmount || new BigNumber(sellAmount || 0).isGreaterThan(new BigNumber(selectedWallet.balance || 0))} className="w-full bg-green-600 hover:bg-green-700 text-white font-medium shadow-sm">
                                    {sellLoading ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <DollarSign className="h-4 w-4 mr-2" />}
                                    {sellLoading ? 'Converting...' : `Convert to NGN`}
                                </Button>

                                {/* Notice */}
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <div className="flex items-start space-x-3">
                                        <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                                        <div className="text-sm text-blue-800">
                                            <p className="font-semibold mb-1">How it works</p>
                                            <p>• Crypto is converted to NGN at market rates minus fees</p>
                                            <p>• NGN is added to your NGN wallet immediately</p>
                                            <p>• Withdraw NGN to your bank account anytime</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : selectedCryptoSymbol ? (
                            <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                                <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">No {selectedCryptoSymbol} to Sell</h3>
                                <p className="text-sm text-gray-600 mb-6">
                                    You don't have any {selectedCryptoSymbol} in your wallet to sell.
                                </p>
                                <Button onClick={() => navigate('/buy-crypto')} variant="outline" className="border-gray-300 hover:border-gray-400">
                                    <TrendingDown className="h-4 w-4 mr-2" />
                                    Buy {selectedCryptoSymbol} First
                                </Button>
                            </div>
                        ) : (
                            <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                                <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a Cryptocurrency</h3>
                                <p className="text-sm text-gray-600 mb-6">
                                    Choose a cryptocurrency from the list to start selling.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
};

export default SellCrypto;