import { useState, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Calculator, User, CheckCircle, CreditCard, Shield, Clock, ArrowUpDown, RefreshCw, Building2, Smartphone, DollarSign, Send, Search } from "lucide-react";
import { useRealTimeRates } from "@/contexts/RealTimeRatesContext";
import { useScrollToTop } from "@/hooks";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useNavigate } from "react-router-dom";
import { SearchableCurrencySelector as ImportedSearchableCurrencySelector } from "@/components/inputs/SearchableCurrencySelector";
import { calculateTransferFee } from "@/services/fees";
import { getCurrencySymbol } from "@/data/currencies";
import api from "@/services/api";

// (FlagIcon removed; provided inside the reusable currency selector)

const SendMoney = () => {
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [sendCurrency, setSendCurrency] = useState("NGN");
  const [receiveCurrency, setReceiveCurrency] = useState("USD");
  
  // Currency search states
  const [sendCurrencyOpen, setSendCurrencyOpen] = useState(false);
  const [receiveCurrencyOpen, setReceiveCurrencyOpen] = useState(false);
  
  // Recipient details
  const [recipientFirstName, setRecipientFirstName] = useState("");
  const [recipientLastName, setRecipientLastName] = useState("");
  const [recipientBank, setRecipientBank] = useState("");
  const [recipientAccount, setRecipientAccount] = useState("");
  const [recipientRouting, setRecipientRouting] = useState("");
  
  // Payment details
  const [paymentMethod, setPaymentMethod] = useState("");
  const [senderBank, setSenderBank] = useState("");
  const [senderAccount, setSenderAccount] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [processing, setProcessing] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  
  const { loading, refreshRates, getRate } = useRealTimeRates();
  const navigate = useNavigate();

  useScrollToTop();

  // Format numbers with locale grouping and fixed fraction digits
  const formatNumber = (value: number, fractionDigits: number = 2) => {
    const numeric = typeof value === 'number' ? value : parseFloat(String(value)) || 0;
    if (!Number.isFinite(numeric)) return (0).toFixed(fractionDigits);
    return numeric.toLocaleString(undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
  };

  // (Currency data and inline selector removed; using reusable selector module instead)

  const [amountError, setAmountError] = useState("");
  const [recipientError, setRecipientError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const normalizeAmount = (value: string): number => {
    if (!value) return 0;
    const cleaned = value.replace(/,/g, "");
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : 0;
  };

  const validateStep1 = (): boolean => {
    const amt = normalizeAmount(amount);
    if (!amount || isNaN(amt) || amt <= 0) {
      setAmountError("Enter a valid amount greater than 0");
      return false;
    }
    setAmountError("");
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!recipientFirstName || !recipientLastName || !recipientBank || !recipientAccount) {
      setRecipientError("Please complete all recipient details");
      return false;
    }
    // Basic account validations by currency/region
    if (receiveCurrency === 'USD') {
      if (!/^\d{4,17}$/.test(recipientAccount)) {
        setRecipientError("Invalid U.S. account number");
        return false;
      }
      if (!recipientRouting || !/^\d{9}$/.test(recipientRouting)) {
        setRecipientError("Routing number (ABA) must be 9 digits");
        return false;
      }
    }
    if (receiveCurrency === 'GBP') {
      if (!/^(\d{2}-){2}\d{2}$/.test((document.getElementById('sort-code') as HTMLInputElement)?.value || '')) {
        setRecipientError("Sort code must be in the format 12-34-56");
        return false;
      }
    }
    if (receiveCurrency === 'EUR') {
      const iban = (document.getElementById('iban') as HTMLInputElement)?.value || '';
      const ibanSanitized = iban.replace(/\s+/g, '').toUpperCase();
      if (ibanSanitized.length < 15 || ibanSanitized.length > 34) {
        setRecipientError("Invalid IBAN");
        return false;
      }
    }
    if (receiveCurrency === 'INR') {
      const ifsc = (document.getElementById('ifsc') as HTMLInputElement)?.value || '';
      if (!/^[A-Z]{4}0\d{6}$/i.test(ifsc)) {
        setRecipientError("Invalid IFSC code");
        return false;
      }
    }
    setRecipientError("");
    return true;
  };

  const validateStep3 = (): boolean => {
    if (!paymentMethod) {
      setPaymentError("Select a payment method");
      return false;
    }
    if (paymentMethod === 'bank') {
      if (!senderBank || !senderAccount) {
        setPaymentError("Provide your bank and account number");
        return false;
      }
    }
    if (paymentMethod === 'card') {
      const digits = (cardNumber || '').replace(/\s+/g, '');
      if (!/^\d{12,19}$/.test(digits)) {
        setPaymentError("Enter a valid card number");
        return false;
      }
    }
    setPaymentError("");
    return true;
  };

  const nextStep = () => {
    console.log('Moving to next step:', step + 1);
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;
    setStep(step + 1);
  };
  const prevStep = () => {
    console.log('Moving to previous step:', step - 1);
    setStep(step - 1);
  };

  const transferFee = amount 
    ? calculateTransferFee({ amount: normalizeAmount(amount), fromCurrency: sendCurrency, toCurrency: receiveCurrency, paymentMethod: paymentMethod as any })
    : 0;
  const exchangeRate = getRate(sendCurrency, receiveCurrency) || 1;
  const recipientAmount = amount ? normalizeAmount(amount) * exchangeRate : 0;

  // Swap currencies function
  const swapCurrencies = () => {
    console.log('Swapping currencies:', { from: sendCurrency, to: receiveCurrency });
    const tempSend = sendCurrency;
    setSendCurrency(receiveCurrency);
    setReceiveCurrency(tempSend);
    
    // Close any open currency selectors
    setSendCurrencyOpen(false);
    setReceiveCurrencyOpen(false);
    
    // Recalculate amount based on new direction
    if (amount && recipientAmount) {
      setAmount(recipientAmount.toFixed(2));
    }
  };

  const handleRefreshRates = () => {
            refreshRates();
  };

  // Generate transaction ID
  const generateTransactionId = () => {
    return 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
  };

  // Process the actual transfer (initialize real payment)
  const processTransfer = async () => {
    console.log('Send Money Now clicked!');
    console.log('Transfer data:', { 
      amount, 
      sendCurrency, 
      receiveCurrency, 
      recipientAmount,
      recipientFirstName,
      recipientLastName,
      recipientBank,
      recipientAccount,
      paymentMethod,
      transferFee
    });
    
    setProcessing(true);
    
    try {
      console.log('Initializing payment with provider...');
      const methodId = paymentMethod === 'bank' ? 'bank_transfer_paystack' : paymentMethod === 'card' ? 'card_paystack' : 'card_paystack';
      if ((methodId.includes('paystack')) && sendCurrency !== 'NGN') {
        alert('Selected payment method requires NGN. Switch sending currency to NGN or choose a different method.');
        setProcessing(false);
        return;
      }
      const callbackUrl = `${window.location.origin}/payment/callback`;
      const initRes = await api.post('/payments/initialize', {
        amount: normalizeAmount(amount),
        currency: methodId.includes('paystack') ? 'NGN' : sendCurrency,
        paymentMethod: methodId,
        callbackUrl,
        metadata: {
          sendCurrency,
          receiveCurrency,
          recipientAmount,
          recipientName: `${recipientFirstName} ${recipientLastName}`,
          recipientBank,
          recipientAccount
        }
      });
      const initData = initRes.data;
      if (!initData.success || !initData.data) throw new Error(initData.message || 'Payment init error');

      const authUrl = initData.data.authorization_url || initData.data.authorizationUrl || initData.data.authorizationURL;
      if (!authUrl) throw new Error('No authorization URL returned');

      window.location.href = authUrl;
      
    } catch (error: any) {
      console.error('Transfer failed:', error);
      const msg = error?.response?.data?.message || error?.message || 'Failed to initialize payment';
      console.error('Error details:', error?.response?.data || { message: msg });
      alert(msg);
      setProcessing(false);
      // Handle error - show error message
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Modern Hero Section */}
      <div className="bg-brand-blue py-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/5"></div>
        <div className="absolute inset-0 brand-pattern-blue opacity-10"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-8">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center shadow-2xl">
                <Send className="w-10 h-10 text-white" />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-8 font-heading leading-tight">
              Send Money <span className="text-brand-green-light">Globally</span>
            </h1>
            

            

          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-4 -mt-4 relative z-20">
        <div className="max-w-2xl mx-auto">
          {/* Modern Progress Indicator */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2 mb-3 backdrop-blur-sm">
            <div className="flex justify-center items-center">
              <div className="flex items-center justify-center w-full max-w-xl mx-auto">
                {[
                  { num: 1, label: "Amount", icon: Calculator },
                  { num: 2, label: "Recipient", icon: User },
                  { num: 3, label: "Payment", icon: CreditCard },
                  { num: 4, label: "Confirm", icon: CheckCircle }
                ].map((item, index) => (
                  <div key={item.num} className="flex items-center flex-1">
                    <div className="flex flex-col items-center">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all duration-300 ${
                        step >= item.num 
                          ? 'bg-brand-blue text-white border-transparent' 
                          : 'bg-gray-50 text-gray-400 border-gray-200'
                      }`}>
                        {step > item.num ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : (
                          <item.icon className="h-3 w-3" />
                        )}
                      </div>
                      <p className={`text-xs mt-0.5 font-medium transition-colors duration-300 ${
                        step >= item.num ? 'text-brand-blue' : 'text-gray-500'
                      }`}>
                        {item.label}
                      </p>
                    </div>
                    {index < 3 && (
                      <div className="flex-1 mx-2">
                        <div className={`h-1 rounded-full transition-all duration-300 ${
                          step > item.num 
                            ? 'bg-brand-blue' 
                            : 'bg-gray-200'
                        }`}></div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Modern Step Content */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            {/* Step Header */}
            <div className="bg-gray-50 px-4 py-3 text-center border-b border-gray-200">
              <div className="flex items-center justify-center mb-2">
                <div className="w-8 h-8 bg-brand-blue rounded-lg flex items-center justify-center">
                  {step === 1 && <Calculator className="h-4 w-4 text-white" />}
                  {step === 2 && <User className="h-4 w-4 text-white" />}
                  {step === 3 && <CreditCard className="h-4 w-4 text-white" />}
                  {step === 4 && <CheckCircle className="h-4 w-4 text-white" />}
                </div>
              </div>
              
              <h2 className="text-lg font-bold text-brand-charcoal-dark mb-1 font-heading">
                {step === 1 && "Enter Transfer Amount"}
                {step === 2 && "Recipient Information"} 
                {step === 3 && "Payment Method"}
                {step === 4 && "Confirm & Send"}
              </h2>
              

            </div>
            
            <div className="p-4 space-y-4">
              {/* Step 1: Modern Amount Input */}
              {step === 1 && (
                <div className="space-y-4">
                  {/* Send Amount Card */}
                  <div className="bg-gradient-to-r from-brand-blue/5 to-brand-green/5 rounded-lg p-4 border border-brand-blue/10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-brand-blue rounded-xl flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-brand-charcoal-dark">You Send</h3>
    
                      </div>
                    </div>
                    
                    <div className="relative">
                      <Input
                        id="send-amount"
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => {
                          const raw = e.target.value;
                          // Allow only digits and at most one decimal point
                          const cleaned = raw.replace(/[^\d.,]/g, "").replace(/,/g, "");
                          const parts = cleaned.split(".");
                          const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned;
                          // Format with commas on the fly
                          const [intPart, decPart] = normalized.split(".");
                          const intNum = intPart ? parseInt(intPart, 10) : 0;
                          const withCommas = Number.isFinite(intNum) ? intNum.toLocaleString() : "";
                          const formatted = decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
                          setAmount(formatted);
                        }}
                        className="text-4xl md:text-5xl font-bold pr-36 h-20 text-center bg-white border-3 border-brand-blue/20 focus:border-brand-blue shadow-lg rounded-2xl text-brand-charcoal-dark placeholder:text-gray-300"
                      />
                      {amountError && (
                        <div className="mt-2 text-center text-sm text-red-600">{amountError}</div>
                      )}
                      <div className="absolute right-6 top-1/2 -translate-y-1/2">
                        <ImportedSearchableCurrencySelector
                          value={sendCurrency}
                          onValueChange={setSendCurrency}
                          open={sendCurrencyOpen}
                          onOpenChange={setSendCurrencyOpen}
                          side="send"
                        />
                      </div>
                    </div>
                    
                    {/* Search Hint */}
                    <div className="text-center mt-2">
                      <p className="text-xs text-brand-charcoal-light flex items-center justify-center gap-1">
                        <Search className="w-3 h-3" />
                        Click currency to search from 30+ global currencies
                      </p>
                    </div>
                  </div>

                  {/* Enhanced Swap Button */}
                  <div className="flex justify-center relative">
                    <div className="bg-white rounded-full p-2 shadow-xl border border-gray-200">
                      <Button
                        onClick={swapCurrencies}
                        className="w-16 h-16 rounded-full bg-brand-orange hover:bg-brand-orange-dark text-white shadow-lg transform hover:scale-110 transition-all duration-300 border-0"
                      >
                        <ArrowUpDown className="h-6 w-6" />
                      </Button>
                    </div>
                  </div>

                  {/* Receive Amount Card */}
                  <div className="bg-gradient-to-r from-brand-green/5 to-brand-blue/5 rounded-2xl p-8 border border-brand-green/10">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center">
                        <ArrowRight className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-brand-charcoal-dark">Recipient Receives</h3>
    
                      </div>
                    </div>
                    
                    <div className="relative">
                      <Input
                        id="receive-amount"
                        value={recipientAmount ? formatNumber(recipientAmount, 2) : "0.00"}
                        readOnly
                        className="text-4xl md:text-5xl font-bold pr-36 h-20 text-center bg-white/80 border-3 border-brand-green/20 shadow-lg rounded-2xl text-brand-charcoal-dark cursor-not-allowed"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2">
                        <ImportedSearchableCurrencySelector
                          value={receiveCurrency}
                          onValueChange={setReceiveCurrency}
                          open={receiveCurrencyOpen}
                          onOpenChange={setReceiveCurrencyOpen}
                          side="receive"
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Rate and Fee Information */}
                  <Card className="bg-gray-50 border-gray-200">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="font-semibold text-brand-blue">Transfer Details</h3>
                          <Button
                            onClick={handleRefreshRates}
                            variant="outline"
                            size="sm"
                            disabled={loading}
                            className="border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white font-semibold transition-all duration-300"
                          >
                            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                          </Button>
                          </div>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-600">Transfer fee:</span>
                            <span className="font-bold text-lg text-brand-blue">
                              {getCurrencySymbol(sendCurrency)}{formatNumber(transferFee, 2)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-600">Exchange rate:</span>
                            <span className="font-bold text-lg text-brand-blue">
                              1 {sendCurrency} = {getCurrencySymbol(receiveCurrency)}{formatNumber(exchangeRate, 4)}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Button 
                      onClick={nextStep} 
                      className="w-full h-14 text-lg bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300" 
                        disabled={!amount || normalizeAmount(amount) <= 0}
                    >
                      Continue to Recipient Details <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                </div>
              )}

                {/* Step 2: Recipient Details */}
                {step === 2 && (
                  <div className="space-y-8">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label htmlFor="first-name" className="text-base font-medium text-bridge-gray">First Name</Label>
                        <Input 
                          id="first-name" 
                          placeholder="John" 
                          value={recipientFirstName}
                          onChange={(e) => setRecipientFirstName(e.target.value)}
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                      <div className="space-y-3">
                        <Label htmlFor="last-name" className="text-base font-medium text-bridge-gray">Last Name</Label>
                        <Input 
                          id="last-name" 
                          placeholder="Doe" 
                          value={recipientLastName}
                          onChange={(e) => setRecipientLastName(e.target.value)}
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <Label htmlFor="bank-name" className="text-base font-medium text-bridge-gray">Bank Name</Label>
                      <Select value={recipientBank} onValueChange={setRecipientBank}>
                        <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-brand-blue">
                          <SelectValue placeholder="Select recipient's bank" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60 overflow-y-auto">
                          {/* African Banks */}
                          {receiveCurrency === "NGN" && (
                            <>
                              <SelectItem value="gtbank">Guaranty Trust Bank (GTBank)</SelectItem>
                              <SelectItem value="access">Access Bank</SelectItem>
                              <SelectItem value="firstbank">First Bank of Nigeria</SelectItem>
                              <SelectItem value="zenith">Zenith Bank</SelectItem>
                              <SelectItem value="uba">United Bank for Africa (UBA)</SelectItem>
                              <SelectItem value="fidelity">Fidelity Bank</SelectItem>
                              <SelectItem value="fcmb">First City Monument Bank</SelectItem>
                              <SelectItem value="sterling">Sterling Bank</SelectItem>
                              <SelectItem value="union">Union Bank</SelectItem>
                              <SelectItem value="wema">Wema Bank</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "ZAR" && (
                            <>
                              <SelectItem value="standard_sa">Standard Bank</SelectItem>
                              <SelectItem value="absa">Absa Bank</SelectItem>
                              <SelectItem value="fnb_sa">First National Bank (FNB)</SelectItem>
                              <SelectItem value="nedbank">Nedbank</SelectItem>
                              <SelectItem value="capitec">Capitec Bank</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "KES" && (
                            <>
                              <SelectItem value="kcb">Kenya Commercial Bank (KCB)</SelectItem>
                              <SelectItem value="equity_ke">Equity Bank</SelectItem>
                              <SelectItem value="coop_ke">Co-operative Bank</SelectItem>
                              <SelectItem value="standard_ke">Standard Chartered Kenya</SelectItem>
                              <SelectItem value="barclays_ke">Absa Bank Kenya</SelectItem>
                            </>
                          )}
                          
                          {/* US Banks */}
                          {receiveCurrency === "USD" && (
                            <>
                              <SelectItem value="chase">Chase Bank</SelectItem>
                              <SelectItem value="wells">Wells Fargo</SelectItem>
                              <SelectItem value="boa">Bank of America</SelectItem>
                              <SelectItem value="citibank">Citibank</SelectItem>
                              <SelectItem value="td_us">TD Bank</SelectItem>
                              <SelectItem value="pnc">PNC Bank</SelectItem>
                              <SelectItem value="usbank">U.S. Bank</SelectItem>
                              <SelectItem value="truist">Truist Bank</SelectItem>
                            </>
                          )}
                          
                          {/* European Banks */}
                          {receiveCurrency === "EUR" && (
                            <>
                              <SelectItem value="deutsche">Deutsche Bank</SelectItem>
                              <SelectItem value="commerzbank">Commerzbank</SelectItem>
                              <SelectItem value="bnp">BNP Paribas</SelectItem>
                              <SelectItem value="ing">ING Bank</SelectItem>
                              <SelectItem value="santander">Santander</SelectItem>
                              <SelectItem value="unicredit">UniCredit</SelectItem>
                              <SelectItem value="societe">Société Générale</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "GBP" && (
                            <>
                              <SelectItem value="lloyds">Lloyds Bank</SelectItem>
                              <SelectItem value="barclays">Barclays</SelectItem>
                              <SelectItem value="hsbc">HSBC</SelectItem>
                              <SelectItem value="natwest">NatWest</SelectItem>
                              <SelectItem value="santander_uk">Santander UK</SelectItem>
                              <SelectItem value="nationwide">Nationwide</SelectItem>
                              <SelectItem value="halifax">Halifax</SelectItem>
                            </>
                          )}
                          
                          {/* Asian Banks */}
                          {receiveCurrency === "CNY" && (
                            <>
                              <SelectItem value="icbc">Industrial and Commercial Bank of China</SelectItem>
                              <SelectItem value="ccb">China Construction Bank</SelectItem>
                              <SelectItem value="boc">Bank of China</SelectItem>
                              <SelectItem value="abc">Agricultural Bank of China</SelectItem>
                              <SelectItem value="bocom">Bank of Communications</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "INR" && (
                            <>
                              <SelectItem value="sbi">State Bank of India</SelectItem>
                              <SelectItem value="hdfc">HDFC Bank</SelectItem>
                              <SelectItem value="icici">ICICI Bank</SelectItem>
                              <SelectItem value="axis">Axis Bank</SelectItem>
                              <SelectItem value="kotak">Kotak Mahindra Bank</SelectItem>
                              <SelectItem value="pnb">Punjab National Bank</SelectItem>
                            </>
                          )}
                          {receiveCurrency === "JPY" && (
                            <>
                              <SelectItem value="mitsubishi">Mitsubishi UFJ Financial Group</SelectItem>
                              <SelectItem value="sumitomo">Sumitomo Mitsui Banking</SelectItem>
                              <SelectItem value="mizuho">Mizuho Financial Group</SelectItem>
                              <SelectItem value="resona">Resona Bank</SelectItem>
                            </>
                          )}
                          
                          {/* Middle Eastern Banks */}
                          {receiveCurrency === "AED" && (
                            <>
                              <SelectItem value="emirates_nbd">Emirates NBD</SelectItem>
                              <SelectItem value="adcb">Abu Dhabi Commercial Bank</SelectItem>
                              <SelectItem value="fab">First Abu Dhabi Bank</SelectItem>
                              <SelectItem value="mashreq">Mashreq Bank</SelectItem>
                              <SelectItem value="cbd">Commercial Bank of Dubai</SelectItem>
                            </>
                          )}
                          
                          {/* Canadian Banks */}
                          {receiveCurrency === "CAD" && (
                            <>
                              <SelectItem value="rbc">Royal Bank of Canada</SelectItem>
                              <SelectItem value="td_ca">TD Canada Trust</SelectItem>
                              <SelectItem value="scotiabank">Scotiabank</SelectItem>
                              <SelectItem value="bmo">Bank of Montreal</SelectItem>
                              <SelectItem value="cibc">Canadian Imperial Bank</SelectItem>
                            </>
                          )}
                          
                          {/* Australian Banks */}
                          {receiveCurrency === "AUD" && (
                            <>
                              <SelectItem value="commonwealth">Commonwealth Bank</SelectItem>
                              <SelectItem value="westpac">Westpac</SelectItem>
                              <SelectItem value="anz">ANZ Bank</SelectItem>
                              <SelectItem value="nab">National Australia Bank</SelectItem>
                              <SelectItem value="macquarie">Macquarie Bank</SelectItem>
                            </>
                          )}
                          
                          {/* Default for other currencies */}
                          {!["NGN", "USD", "EUR", "GBP", "CAD", "AUD", "CNY", "INR", "JPY", "AED", "ZAR", "KES"].includes(receiveCurrency) && (
                            <>
                              <SelectItem value="major_bank">Major Local Bank</SelectItem>
                              <SelectItem value="international_bank">International Bank</SelectItem>
                              <SelectItem value="hsbc_global">HSBC</SelectItem>
                              <SelectItem value="citibank_global">Citibank</SelectItem>
                              <SelectItem value="standard_chartered">Standard Chartered</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    {recipientError && (
                      <div className="text-sm text-red-600">{recipientError}</div>
                    )}
                    
                    <div className="space-y-3">
                      <Label htmlFor="account-number" className="text-base font-medium text-bridge-gray">Account Number</Label>
                      <Input 
                        id="account-number" 
                        placeholder="Enter account number" 
                        value={recipientAccount}
                        onChange={(e) => setRecipientAccount(e.target.value)}
                        className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                      />
                    </div>

                    {/* Additional Banking Details by Region */}
                    {(receiveCurrency === "USD") && (
                      <div className="space-y-3">
                        <Label htmlFor="routing-number" className="text-base font-medium text-bridge-gray">Routing Number (ABA)</Label>
                        <Input 
                          id="routing-number" 
                          placeholder="021000021" 
                          value={recipientRouting}
                          onChange={(e) => setRecipientRouting(e.target.value)}
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "CAD" && (
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <Label htmlFor="transit-number" className="text-base font-medium text-bridge-gray">Transit Number</Label>
                          <Input 
                            id="transit-number" 
                            placeholder="12345" 
                            className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                          />
                        </div>
                        <div className="space-y-3">
                          <Label htmlFor="institution-number" className="text-base font-medium text-bridge-gray">Institution Number</Label>
                          <Input 
                            id="institution-number" 
                            placeholder="001" 
                            className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                          />
                        </div>
                      </div>
                    )}

                    {receiveCurrency === "GBP" && (
                      <div className="space-y-3">
                        <Label htmlFor="sort-code" className="text-base font-medium text-bridge-gray">Sort Code</Label>
                        <Input 
                          id="sort-code" 
                          placeholder="12-34-56" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "EUR" && (
                      <div className="space-y-3">
                        <Label htmlFor="iban" className="text-base font-medium text-bridge-gray">IBAN</Label>
                        <Input 
                          id="iban" 
                          placeholder="DE89 3704 0044 0532 0130 00" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "AUD" && (
                      <div className="space-y-3">
                        <Label htmlFor="bsb" className="text-base font-medium text-bridge-gray">BSB Code</Label>
                        <Input 
                          id="bsb" 
                          placeholder="123-456" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "NZD" && (
                      <div className="space-y-3">
                        <Label htmlFor="nz-bank-code" className="text-base font-medium text-bridge-gray">Bank Code</Label>
                        <Input 
                          id="nz-bank-code" 
                          placeholder="12-3456-1234567-12" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "INR" && (
                      <div className="space-y-3">
                        <Label htmlFor="ifsc" className="text-base font-medium text-bridge-gray">IFSC Code</Label>
                        <Input 
                          id="ifsc" 
                          placeholder="SBIN0000123" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}

                    {receiveCurrency === "ZAR" && (
                      <div className="space-y-3">
                        <Label htmlFor="branch-code" className="text-base font-medium text-bridge-gray">Branch Code</Label>
                        <Input 
                          id="branch-code" 
                          placeholder="051001" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                </div>
                    )}

                    {["CNY", "JPY", "KRW", "THB", "MYR", "PHP", "SGD", "HKD"].includes(receiveCurrency) && (
                      <div className="space-y-3">
                        <Label htmlFor="swift-code" className="text-base font-medium text-bridge-gray">SWIFT/BIC Code</Label>
                        <Input 
                          id="swift-code" 
                          placeholder="BKCHCNBJ" 
                          className="h-12 border-2 border-gray-200 focus:border-brand-blue" 
                        />
                      </div>
                    )}
                    
                    <div className="flex space-x-4">
                      <Button 
                        variant="outline" 
                        onClick={prevStep} 
                        className="flex-1 h-12 text-lg border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
                      >
                        Back
                      </Button>
                      <Button 
                        onClick={nextStep} 
                        disabled={!recipientFirstName || !recipientLastName || !recipientBank || !recipientAccount}
                        className="flex-1 h-12 text-lg bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Continue to Payment <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                              </div>
                            </div>
                          )}

                {/* Step 3: Payment Method */}
                {step === 3 && (
                  <div className="space-y-8">
                    <div className="text-center mb-6">
                      <h3 className="text-xl font-semibold text-brand-blue mb-2">Choose Payment Method</h3>
                      <p className="text-gray-600">How would you like to fund this transfer?</p>
                                </div>

                    <div className="grid md:grid-cols-3 gap-4">
                      {/* Bank Account */}
                      <Card 
                        className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
                          paymentMethod === 'bank' ? 'border-2 border-brand-blue bg-brand-blue/10/50' : 'border border-gray-200'
                        }`}
                        onClick={() => setPaymentMethod('bank')}
                      >
                        <CardContent className="p-6 text-center">
                          <Building2 className={`h-8 w-8 mx-auto mb-3 ${paymentMethod === 'bank' ? 'text-brand-blue' : 'text-gray-400'}`} />
                          <h4 className="font-semibold mb-2">Bank Account</h4>
                          <p className="text-sm text-gray-600">Direct bank transfer</p>
                          <p className="text-xs text-green-600 mt-1">Lowest fees</p>
                        </CardContent>
                      </Card>

                      {/* Debit Card */}
                      <Card 
                        className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
                          paymentMethod === 'card' ? 'border-2 border-brand-blue bg-brand-blue/10/50' : 'border border-gray-200'
                        }`}
                        onClick={() => setPaymentMethod('card')}
                      >
                        <CardContent className="p-6 text-center">
                          <CreditCard className={`h-8 w-8 mx-auto mb-3 ${paymentMethod === 'card' ? 'text-brand-blue' : 'text-gray-400'}`} />
                          <h4 className="font-semibold mb-2">Debit Card</h4>
                          <p className="text-sm text-gray-600">Instant transfer</p>
                          <p className="text-xs text-blue-600 mt-1">Fastest option</p>
                        </CardContent>
                      </Card>

                      {/* Mobile Wallet */}
                      <Card 
                        className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
                          paymentMethod === 'wallet' ? 'border-2 border-brand-blue bg-brand-blue/10/50' : 'border border-gray-200'
                        }`}
                        onClick={() => setPaymentMethod('wallet')}
                      >
                        <CardContent className="p-6 text-center">
                          <Smartphone className={`h-8 w-8 mx-auto mb-3 ${paymentMethod === 'wallet' ? 'text-brand-blue' : 'text-gray-400'}`} />
                          <h4 className="font-semibold mb-2">Mobile Wallet</h4>
                          <p className="text-sm text-gray-600">Opay, PalmPay, Kuda</p>
                          <p className="text-xs text-purple-600 mt-1">Convenient</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Payment Details Form */}
                    {paymentMethod && (
                      <Card className="bg-gray-50 border border-gray-200">
                        <CardContent className="p-6">
                          {paymentMethod === 'bank' && (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-brand-blue">Bank Account Details</h4>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="sender-bank">Your Bank</Label>
                                  <Select value={senderBank} onValueChange={setSenderBank}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select your bank" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-60 overflow-y-auto">
                                      {sendCurrency === "NGN" && (
                                        <>
                                          <SelectItem value="gtbank">Guaranty Trust Bank (GTBank)</SelectItem>
                                          <SelectItem value="access">Access Bank</SelectItem>
                                          <SelectItem value="firstbank">First Bank of Nigeria</SelectItem>
                                          <SelectItem value="zenith">Zenith Bank</SelectItem>
                                          <SelectItem value="uba">United Bank for Africa (UBA)</SelectItem>
                                          <SelectItem value="fidelity">Fidelity Bank</SelectItem>
                                          <SelectItem value="fcmb">First City Monument Bank</SelectItem>
                                          <SelectItem value="sterling">Sterling Bank</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "USD" && (
                                        <>
                                          <SelectItem value="chase">Chase Bank</SelectItem>
                                          <SelectItem value="wells">Wells Fargo</SelectItem>
                                          <SelectItem value="boa">Bank of America</SelectItem>
                                          <SelectItem value="citibank">Citibank</SelectItem>
                                          <SelectItem value="pnc">PNC Bank</SelectItem>
                                          <SelectItem value="usbank">U.S. Bank</SelectItem>
                    </>
                  )}
                                      {sendCurrency === "EUR" && (
                                        <>
                                          <SelectItem value="deutsche">Deutsche Bank</SelectItem>
                                          <SelectItem value="bnp">BNP Paribas</SelectItem>
                                          <SelectItem value="ing">ING Bank</SelectItem>
                                          <SelectItem value="santander">Santander</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "GBP" && (
                                        <>
                                          <SelectItem value="lloyds">Lloyds Bank</SelectItem>
                                          <SelectItem value="barclays">Barclays</SelectItem>
                                          <SelectItem value="hsbc">HSBC</SelectItem>
                                          <SelectItem value="natwest">NatWest</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "CAD" && (
                                        <>
                                          <SelectItem value="rbc">Royal Bank of Canada</SelectItem>
                                          <SelectItem value="td_ca">TD Canada Trust</SelectItem>
                                          <SelectItem value="scotiabank">Scotiabank</SelectItem>
                                          <SelectItem value="bmo">Bank of Montreal</SelectItem>
                                        </>
                                      )}
                                      {sendCurrency === "AUD" && (
                                        <>
                                          <SelectItem value="commonwealth">Commonwealth Bank</SelectItem>
                                          <SelectItem value="westpac">Westpac</SelectItem>
                                          <SelectItem value="anz">ANZ Bank</SelectItem>
                                          <SelectItem value="nab">National Australia Bank</SelectItem>
                                        </>
                                      )}
                                      {!["NGN", "USD", "EUR", "GBP", "CAD", "AUD"].includes(sendCurrency) && (
                                        <>
                                          <SelectItem value="major_bank">Major Local Bank</SelectItem>
                                          <SelectItem value="international_bank">International Bank</SelectItem>
                                          <SelectItem value="hsbc_global">HSBC</SelectItem>
                                          <SelectItem value="citibank_global">Citibank</SelectItem>
                                        </>
                                      )}
                                    </SelectContent>
                                  </Select>
                          </div>
                                <div className="space-y-2">
                                  <Label htmlFor="sender-account">Account Number</Label>
                                  <Input 
                                    id="sender-account" 
                                    placeholder="Your account number"
                                    value={senderAccount}
                                    onChange={(e) => setSenderAccount(e.target.value)}
                                  />
                            </div>
                              </div>
                            </div>
                          )}

                          {paymentMethod === 'card' && (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-brand-blue">Debit Card Details</h4>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="card-number">Card Number</Label>
                                  <Input 
                                    id="card-number" 
                                    placeholder="1234 5678 9012 3456"
                                    value={cardNumber}
                                    onChange={(e) => setCardNumber(e.target.value)}
                                  />
                            </div>
                                <div className="space-y-2">
                                  <Label htmlFor="card-expiry">Expiry Date</Label>
                                  <Input id="card-expiry" placeholder="MM/YY" />
                            </div>
                              </div>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="card-cvv">CVV</Label>
                                  <Input id="card-cvv" placeholder="123" type="password" />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="card-name">Cardholder Name</Label>
                                  <Input id="card-name" placeholder="John Doe" />
                                </div>
                              </div>
                            </div>
                          )}

                          {paymentMethod === 'wallet' && (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-brand-blue">Mobile Wallet</h4>
                              <div className="space-y-2">
                                <Label htmlFor="wallet-phone">Phone Number</Label>
                                <Input id="wallet-phone" placeholder="+234 xxx xxx xxxx" />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="wallet-pin">Wallet PIN</Label>
                                <Input id="wallet-pin" placeholder="Enter your wallet PIN" type="password" />
                              </div>
                            </div>
                )}
                      </CardContent>
                    </Card>
                    )}
                    
                    {paymentError && (
                      <div className="text-sm text-red-600">{paymentError}</div>
                    )}
                    <div className="flex space-x-4">
                      <Button 
                        variant="outline" 
                        onClick={prevStep} 
                        className="flex-1 h-12 text-lg border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
                      >
                        Back
                      </Button>
                      <Button 
                        onClick={nextStep} 
                        disabled={!paymentMethod}
                        className="flex-1 h-12 text-lg bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Continue to Review <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                        </div>
                      </div>
                )}

                {/* Step 4: Confirmation */}
                {step === 4 && (
                  <div className="space-y-8">
                    <Card className="bg-gray-50 border-gray-200">
                      <CardContent className="p-8">
                        <div className="space-y-6">
                          <div className="text-center">
                            <h3 className="text-2xl font-bold text-brand-blue mb-2">Transfer Summary</h3>
                            <p className="text-gray-600">Please review your transfer details</p>
                        </div>
                          
                          <div className="space-y-4">
                            <div className="flex justify-between items-center py-2 border-b border-gray-200">
                              <span className="text-gray-600 text-lg">You send:</span>
                              <span className="font-bold text-2xl text-brand-blue">
                                {getCurrencySymbol(sendCurrency)}{formatNumber(normalizeAmount(amount || "0"), 2)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-gray-200">
                              <span className="text-gray-600 text-lg">Transfer fee:</span>
                              <span className="font-bold text-xl text-bridge-gray">
                                {getCurrencySymbol(sendCurrency)}{formatNumber(transferFee, 2)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b-2 border-brand-blue/30">
                              <span className="text-gray-600 text-lg">Total cost:</span>
                              <span className="font-bold text-xl text-brand-blue">
                                {getCurrencySymbol(sendCurrency)}{formatNumber((normalizeAmount(amount || "0") + transferFee), 2)}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-4 bg-brand-green/10 rounded-lg px-4">
                              <span className="text-gray-600 text-lg">Recipient receives:</span>
                              <span className="font-bold text-3xl text-bridge-orange">
                                {getCurrencySymbol(receiveCurrency)} {formatNumber(recipientAmount, 2)}
                              </span>
                            </div>
                          </div>
                        </div>
              </CardContent>
            </Card>

                    {/* Security Features */}
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg border border-green-200">
                        <Shield className="h-6 w-6 text-green-600" />
                        <div>
                          <p className="font-medium text-green-800">Secure Transfer</p>
                          <p className="text-sm text-green-600">256-bit encryption</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <Clock className="h-6 w-6 text-blue-600" />
                        <div>
                          <p className="font-medium text-blue-800">Fast Delivery</p>
                          <p className="text-sm text-blue-600">Same day or next day</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <CreditCard className="h-6 w-6 text-purple-600" />
                        <div>
                          <p className="font-medium text-purple-800">Low Fees</p>
                          <p className="text-sm text-purple-600">Starting at 1.5%</p>
                    </div>
                  </div>
            </div>

                    <div className="flex space-x-4">
                      <Button 
                        variant="outline" 
                        onClick={prevStep} 
                        className="flex-1 h-12 text-lg border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white transition-all duration-300"
                      >
                        Back
                      </Button>
                      <Button 
                        onClick={processTransfer}
                        disabled={processing}
                        className="flex-1 h-12 text-lg bg-gradient-to-r from-brand-orange to-brand-orange/90 hover:from-brand-orange/90 hover:to-brand-orange text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                      >
                        {processing ? (
                          <>
                            <RefreshCw className="animate-spin h-5 w-5 mr-2" />
                            Processing Transfer...
                          </>
                        ) : (
                          <>
                            Send Money Now <ArrowRight className="ml-2 h-5 w-5" />
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SendMoney;
