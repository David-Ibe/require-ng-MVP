// Required imports - all kept
import { FEATURE_FLAGS } from '@/config/featureFlags';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Send, Check, AlertTriangle, RefreshCw, Wallet, Search, ArrowRight } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useScrollToTop } from '@/hooks';
import { useRealTimeRates } from '@/contexts/RealTimeRatesContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { walletAPI, cryptoAPI } from '@/services/api';

// New Imports for Financial Precision and Validation
import BigNumber from 'bignumber.js';
import { formatBalance } from '@/utils/formatBalance';
import { validateCryptoAddress } from '@/utils/validation';
import { CRYPTO_CONFIG } from '@/config/crypto'; // Centralized config for cleaner code

// -----------------------------------------------------------------------------
// CORE COMPONENT
// -----------------------------------------------------------------------------
const SendCrypto = () => {
    // Hooks - Consolidated and cleaner
    useScrollToTop();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { getCryptoPrice } = useRealTimeRates();
    const [btcFeeRateSatsPerVb, setBtcFeeRateSatsPerVb] = useState<number | null>(null);
    const [estimatedBtcFee, setEstimatedBtcFee] = useState<string>('');
    const [selectedCryptoSymbol, setSelectedCryptoSymbol] = useState('');
    const [userWallets, setUserWallets] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [recipientAddress, setRecipientAddress] = useState('');
    const [sendAmount, setSendAmount] = useState('');
    const [sendLoading, setSendLoading] = useState(false);
    const [validationErrors, setValidationErrors] = useState({
        recipient: '',
        amount: ''
    });

    // -----------------------------------------------------------------------------
    // DATA & STATE MANAGEMENT
    // -----------------------------------------------------------------------------

    // Memoize the filtered and feature-flagged cryptocurrency list for performance
    const supportedCryptocurrencies = useMemo(() => {
        return Object.values(CRYPTO_CONFIG).filter(crypto => {
            const flagKey = `enable${crypto.symbol}` as keyof typeof FEATURE_FLAGS;
            return FEATURE_FLAGS[flagKey];
        });
    }, []);

    // Memoize the filtered cryptocurrencies based on search term
    const filteredCryptocurrencies = useMemo(() => {
        return supportedCryptocurrencies.filter(crypto =>
            crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, supportedCryptocurrencies]);

    // Get selected crypto & wallet config
    const selectedCryptoConfig = useMemo(() => {
        return supportedCryptocurrencies.find(c => c.symbol === selectedCryptoSymbol);
    }, [selectedCryptoSymbol, supportedCryptocurrencies]);

    const selectedWallet = useMemo(() => {
        return userWallets.find(w => w.cryptoType === selectedCryptoSymbol || w.currency === selectedCryptoSymbol);
    }, [userWallets, selectedCryptoSymbol]);

    // Calculate USD value of the send amount using BigNumber.js
    const usdValue = useMemo(() => {
        const amountBN = new BigNumber(sendAmount || 0);
        const price = new BigNumber(getCryptoPrice(selectedCryptoSymbol) || 0);
        return amountBN.multipliedBy(price).toFixed(2);
    }, [sendAmount, selectedCryptoSymbol, getCryptoPrice]);

    // -----------------------------------------------------------------------------
    // ASYNCHRONOUS DATA FETCHING
    // -----------------------------------------------------------------------------

    const loadUserWallets = useCallback(async () => {
        try {
            setLoading(true);
            const response = await walletAPI.getMe();
            if (response.data?.data?.wallets) {
                setUserWallets(response.data.data.wallets);
            } else {
                console.warn('⚠️ No wallets found in response');
                setUserWallets([]);
            }
        } catch (error) {
            console.error('❌ Error loading wallets:', error);
            toast.error('Failed to load wallets');
            setUserWallets([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            loadUserWallets();
        }
    }, [user, loadUserWallets]);

    // Debug: Log wallet data when it changes
    useEffect(() => {
        if (userWallets.length > 0) {
            console.log('💰 Available wallets:', userWallets.map(w => ({
                currency: w.currency,
                cryptoType: w.cryptoType,
                balance: w.balance,
                address: w.address
            })));
        }
    }, [userWallets]);

    // Fetch BTC fee rate and estimate fee when BTC is selected or amount changes
    useEffect(() => {
        const fetchBtcFee = async () => {
            if (selectedCryptoSymbol !== 'BTC') {
                setBtcFeeRateSatsPerVb(null);
                setEstimatedBtcFee('');
                return;
            }
            try {
                const res = await fetch('/api/transactions/fees/bitcoin');
                const data = await res.json();
                const satsPerVb = data?.data?.satsPerVb || data?.satsPerVb;
                if (satsPerVb) {
                    setBtcFeeRateSatsPerVb(Number(satsPerVb));
                    // Rough estimate: typical tx virtual size ~ 250 vB (1-in, 2-out P2WPKH)
                    const vbytes = 250;
                    const feeSats = Number(satsPerVb) * vbytes;
                    const feeBtc = feeSats / 1e8;
                    setEstimatedBtcFee(feeBtc.toFixed(8));
                } else {
                    setBtcFeeRateSatsPerVb(null);
                    setEstimatedBtcFee('');
                }
            } catch (_) {
                setBtcFeeRateSatsPerVb(null);
                setEstimatedBtcFee('');
            }
        };
        fetchBtcFee();
    }, [selectedCryptoSymbol, sendAmount]);

    // -----------------------------------------------------------------------------
    // TRANSACTION LOGIC & VALIDATION
    // -----------------------------------------------------------------------------

    const validateInputs = () => {
        const errors = { recipient: '', amount: '' };
        let isValid = true;

        // Recipient address validation
        if (!recipientAddress) {
            errors.recipient = 'Recipient address is required.';
            isValid = false;
        } else if (selectedCryptoConfig?.network && !validateCryptoAddress(recipientAddress, selectedCryptoConfig.network)) {
            errors.recipient = 'Invalid wallet address for this network.';
            isValid = false;
        }

        // Amount validation using BigNumber.js
        const amountBN = new BigNumber(sendAmount || 0);
        const balanceBN = new BigNumber(selectedWallet?.balance || 0);

        if (amountBN.isLessThanOrEqualTo(0)) {
            errors.amount = 'Amount must be greater than zero.';
            isValid = false;
        } else if (amountBN.isGreaterThan(balanceBN)) {
            errors.amount = 'Insufficient balance.';
            isValid = false;
        }

        // For BTC, ensure amount + estimated network fee does not exceed balance
        if (selectedCryptoSymbol === 'BTC' && estimatedBtcFee) {
            const feeBN = new BigNumber(estimatedBtcFee || '0');
            if (amountBN.plus(feeBN).isGreaterThan(balanceBN)) {
                errors.amount = 'Insufficient balance for amount + network fee.';
                isValid = false;
            }
        }

        
        setValidationErrors(errors);
        return isValid;
    };

    const handleSendCrypto = async () => {
        if (!validateInputs()) return;

        try {
            setSendLoading(true);
            const amountBN = new BigNumber(sendAmount);

            console.log('🚀 Sending crypto transaction:', {
                currency: selectedCryptoSymbol,
                amount: amountBN.toString(),
                recipient: recipientAddress,
                wallet: selectedWallet
            });

            // API call with BigNumber string to prevent precision errors
            const response = await walletAPI.send(selectedCryptoSymbol, recipientAddress, amountBN.toString());

            console.log('📤 Send API response:', response);

            if (response.data?.success) {
                const tx = response.data?.data;
                toast.success(`Successfully sent ${formatBalance(Number(amountBN.toString()), selectedCryptoSymbol)} ${selectedCryptoSymbol}!`);
                setSendAmount('');
                setRecipientAddress('');
                await loadUserWallets();
                // Redirect to transaction success page with details and allow transactions page to refresh
                try {
                    navigate('/transaction-success', { state: { transactionType: 'crypto', tx, currency: selectedCryptoSymbol } });
                } catch (_) {
                    // Fallback: go to transactions list
                    navigate('/transactions');
                }
            } else {
                // Handle API-specific business logic errors
                console.error('❌ Send transaction failed:', response.data);
                toast.error(response.data?.message || 'Transaction failed. Please try again.');
            }
        } catch (error) {
            console.error('❌ Error sending crypto:', error);
            console.error('❌ Error response:', error.response?.data);
            toast.error(`Transaction failed: ${error.response?.data?.message || 'Please try again.'}`);
        } finally {
            setSendLoading(false);
        }
    };

    const handleMaxAmount = () => {
        if (!selectedWallet) return;
        const balanceBN = new BigNumber(selectedWallet.balance || 0);
        // For BNB, reserve a small buffer for gas so "Send Max" remains sendable
        if (selectedCryptoSymbol === 'BNB') {
            const buffer = new BigNumber(0.0003); // conservative gas buffer
            const safe = balanceBN.minus(buffer);
            setSendAmount(safe.isGreaterThan(0) ? safe.toString() : '0');
            return;
        }
        setSendAmount(balanceBN.toString());
    };

    // -----------------------------------------------------------------------------
    // RENDER LOGIC
    // -----------------------------------------------------------------------------

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <main className="max-w-6xl mx-auto px-6 py-8">
                {/* Clean Header */}
                 <div className="mb-8">
                     <Button
                       onClick={() => navigate(-1)}
                       variant="outline"
                       className="mb-6 p-2 h-auto font-semibold rounded-lg border border-gray-400 text-gray-900 hover:text-blue-800 hover:border-blue-500 hover:bg-blue-50"
                     >
                         <ArrowLeft className="h-4 w-4 mr-2 text-gray-800" />
                         Back
                     </Button>
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-semibold text-gray-900 mb-2">Send</h1>
                            <p className="text-gray-600">Send crypto to any wallet address</p>
                        </div>
                        <Button onClick={() => navigate('/send-bitcoin')} className="bg-blue-600 hover:bg-blue-700 text-white border-transparent shadow">
                            <ArrowRight className="h-4 w-4 mr-2" />
                            Send BTC
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Asset Selection */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Asset</h2>
                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input placeholder="Search assets..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500" />
                        </div>
                        <div className="space-y-1 max-h-96 overflow-y-auto">
                            {loading ? (
                                <div className="flex items-center justify-center py-8">
                                    <RefreshCw className="h-5 w-5 animate-spin text-gray-400" />
                                </div>
                            ) : (
                                filteredCryptocurrencies.map((crypto) => {
                                    const userWallet = userWallets.find(w => w.cryptoType === crypto.symbol || w.currency === crypto.symbol);
                                    const balance = Number(userWallet?.balance ?? 0);
                                    const isSelected = selectedCryptoSymbol === crypto.symbol;

                                    return (
                                        <div key={crypto.symbol} onClick={() => setSelectedCryptoSymbol(crypto.symbol)} className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all duration-200 ${isSelected ? 'bg-blue-50 border border-blue-300 shadow-sm' : 'hover:bg-gray-50 border border-gray-200 hover:border-gray-300'}`}>
                                            <div className="flex items-center space-x-3">
                                                <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center border border-gray-200`}>
                                                    <span className="text-sm font-bold text-gray-700">{crypto.symbol.slice(0, 2)}</span>
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-900">{crypto.symbol}</div>
                                                    <div className="text-sm text-gray-500">{crypto.name}</div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                {userWallet ? (
                                                    <div className="text-sm text-gray-900 font-medium">
                                                        {formatBalance(balance, crypto.symbol)}
                                                    </div>
                                                ) : (
                                                    <div className="text-sm text-gray-400">
                                                        No wallet
                                                    </div>
                                                )}
                                                <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full mt-1">
                                                    {crypto.network}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Send Details */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Send Details</h2>
                        {selectedCryptoSymbol && selectedWallet ? (
                            <div className="space-y-4">
                                {/* Available Balance */}
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-blue-700">Available Balance</span>
                                        <span className="text-sm font-semibold text-blue-900">
                                            {formatBalance(selectedWallet.balance, selectedCryptoSymbol)}
                                        </span>
                                    </div>
                                </div>

                                {/* Recipient Address */}
                                <div>
                                    <label className="text-sm font-medium text-gray-900 mb-2 block">
                                        Recipient Address
                                    </label>
                                    <Input type="text" placeholder={`Enter ${selectedCryptoSymbol} address`} value={recipientAddress} onChange={(e) => {
                                        setRecipientAddress(e.target.value);
                                        setValidationErrors(prev => ({ ...prev, recipient: '' }));
                                    }} className="bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500" />
                                    {validationErrors.recipient && <p className="text-red-500 text-xs mt-1">{validationErrors.recipient}</p>}
                                </div>

                                {/* Amount */}
                                <div>
                                    <label className="text-sm font-medium text-gray-900 mb-2 block">
                                        Amount
                                    </label>
                                    <div className="relative">
                                        <Input type="number" placeholder="0.00" value={sendAmount} onChange={(e) => {
                                            setSendAmount(e.target.value);
                                            setValidationErrors(prev => ({ ...prev, amount: '' }));
                                        }} className="bg-gray-50 border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-900 placeholder:text-gray-500 pr-16" step="0.000001" />
                                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                                            {selectedCryptoSymbol}
                                        </div>
                                    </div>
                                    {validationErrors.amount && <p className="text-red-500 text-xs mt-1">{validationErrors.amount}</p>}
                                    {sendAmount && (
                                        <div className="text-xs text-gray-500 mt-1">
                                            ≈ ${usdValue} USD
                                        </div>
                                    )}
                                    {selectedCryptoSymbol === 'BTC' && estimatedBtcFee && (
                                        <div className="text-xs text-gray-600 mt-2">
                                            Estimated network fee: <span className="font-medium">{estimatedBtcFee} BTC</span>
                                            {(() => {
                                                const price = getCryptoPrice('BTC') || 0;
                                                const usd = (parseFloat(estimatedBtcFee) * price).toFixed(2);
                                                return price ? ` (~$${usd})` : '';
                                            })()}
                                        </div>
                                    )}
                                    {selectedCryptoSymbol === 'BNB' && (
                                        <div className="mt-2 flex items-center gap-2">
                                            <Button type="button" size="sm" variant="outline" className="border-gray-300" onClick={() => setSendAmount('0.0005')}>
                                                Set 0.0005 BNB
                                            </Button>
                                            <span className="text-xs text-gray-500">Quick set a lower, sendable amount.</span>
                                        </div>
                                    )}
                                </div>

                                {/* Max Button */}
                                <Button onClick={handleMaxAmount} variant="outline" size="sm" className="text-xs border-gray-300 text-gray-700 hover:border-blue-500 hover:text-blue-700 hover:bg-blue-50">
                                    Send Max
                                </Button>

                                {/* Send Button */}
                                <Button onClick={handleSendCrypto} disabled={sendLoading || !sendAmount || !recipientAddress || !!validationErrors.recipient || !!validationErrors.amount} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm">
                                    {sendLoading ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                                    {sendLoading ? 'Sending...' : `Send ${selectedCryptoSymbol}`}
                                </Button>

                                {/* Network Warning */}
                                {selectedCryptoConfig && (
                                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                                        <div className="flex items-start space-x-3">
                                            <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                                            <div className="text-sm text-amber-800">
                                                <p className="font-semibold mb-1">Network Warning</p>
                                                <p>Ensure the recipient address supports {selectedCryptoConfig.symbol} on the **{selectedCryptoConfig.network}** network.</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : selectedCryptoSymbol ? (
                            <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                                <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">No {selectedCryptoSymbol} Wallet</h3>
                                <p className="text-sm text-gray-600 mb-6">
                                    You don't have a {selectedCryptoSymbol} wallet yet. Create one to start sending.
                                </p>
                                <Button onClick={() => navigate('/deposit-crypto')} variant="outline" className="border-gray-300 hover:border-gray-400">
                                    <ArrowRight className="h-4 w-4 mr-2" />
                                    Go to Deposit
                                </Button>
                            </div>
                        ) : (
                            <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                                <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a Cryptocurrency</h3>
                                <p className="text-sm text-gray-600 mb-6">
                                    Choose a cryptocurrency from the list to start sending.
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

export default SendCrypto;