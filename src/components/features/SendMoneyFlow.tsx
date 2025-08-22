import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Calculator, User, CheckCircle, CreditCard, Shield, Clock } from "lucide-react";
import { useExchangeRate } from "@/contexts/ExchangeRateContext";

const SendMoneyFlow = () => {
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState("");
  const [recipientCurrency, setRecipientCurrency] = useState("USD");
  const { getRate, convertAmount } = useExchangeRate();

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  const transferFee = amount ? parseFloat(amount) * 0.015 : 0;
  const exchangeRate = getRate('NGN', recipientCurrency);
  const recipientAmount = amount ? convertAmount(parseFloat(amount), 'NGN', recipientCurrency) : 0;

  return (
    <section className="py-16 lg:py-24 bg-gray-50" id="pay">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-bold text-brand-charcoal-dark mb-4 font-heading">
            Send Money Worldwide
          </h2>
          <p className="text-xl text-brand-charcoal-light">
            Fast, secure, and affordable money transfers to 50+ countries
          </p>
        </div>

        {/* Modern Progress Indicator */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8 mb-12 backdrop-blur-sm">
          <div className="flex justify-center items-center">
            <div className="flex items-center max-w-2xl w-full">
              {[
                { num: 1, label: "Amount", icon: Calculator },
                { num: 2, label: "Recipient", icon: User },
                { num: 3, label: "Confirm", icon: CheckCircle }
              ].map((item, index) => (
                <div key={item.num} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border-2 transition-all duration-500 transform ${
                      step >= item.num 
                        ? 'bg-gradient-to-r from-brand-blue to-brand-green text-white border-transparent shadow-lg scale-110' 
                        : 'bg-gray-50 text-gray-400 border-gray-200 hover:border-gray-300'
                    }`}>
                      {step > item.num ? (
                        <CheckCircle className="h-8 w-8" />
                      ) : (
                        <item.icon className="h-8 w-8" />
                      )}
                    </div>
                    <p className={`text-sm mt-3 font-medium transition-colors duration-300 ${
                      step >= item.num ? 'text-brand-blue' : 'text-gray-500'
                    }`}>
                      {item.label}
                    </p>
                  </div>
                  {index < 2 && (
                    <div className="flex-1 mx-4">
                      <div className={`h-2 rounded-full transition-all duration-500 ${
                        step > item.num 
                          ? 'bg-gradient-to-r from-brand-blue to-brand-green' 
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
        <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden backdrop-blur-sm">
          {/* Step Header */}
          <div className="bg-gray-50 px-8 py-10 text-center border-b border-gray-100">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-brand-blue rounded-2xl flex items-center justify-center shadow-lg">
                {step === 1 && <Calculator className="h-8 w-8 text-white" />}
                {step === 2 && <User className="h-8 w-8 text-white" />}
                {step === 3 && <CheckCircle className="h-8 w-8 text-white" />}
              </div>
            </div>
            
            <h2 className="text-3xl font-bold text-brand-charcoal-dark mb-3 font-heading">
              {step === 1 && "Enter Amount"}
              {step === 2 && "Recipient Details"} 
              {step === 3 && "Confirm & Send"}
            </h2>
            
            <p className="text-lg text-brand-charcoal-light">
              {step === 1 && "How much do you want to send?"}
              {step === 2 && "Who are you sending money to?"}
              {step === 3 && "Review your transfer details"}
            </p>
          </div>
          
          <div className="p-10 space-y-10">
            
            {/* Step 1: Amount */}
            {step === 1 && (
              <div className="space-y-8">
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <Label htmlFor="send-amount" className="text-base font-medium">You send</Label>
                    <div className="relative">
                      <Input
                        id="send-amount"
                        type="number"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="text-3xl font-bold pr-20 h-16 text-center"
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-lg">
                        NGN
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="receive-amount" className="text-base font-medium">Recipient receives</Label>
                    <div className="relative">
                      <Input
                        id="receive-amount"
                        value={recipientAmount.toFixed(2)}
                        readOnly
                        className="text-3xl font-bold pr-20 h-16 text-center bg-muted"
                      />
                      <Select value={recipientCurrency} onValueChange={setRecipientCurrency}>
                        <SelectTrigger className="absolute right-2 top-1/2 -translate-y-1/2 w-16 border-0 bg-transparent">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">USD</SelectItem>
                          <SelectItem value="EUR">EUR</SelectItem>
                          <SelectItem value="GBP">GBP</SelectItem>
                          <SelectItem value="CAD">CAD</SelectItem>
                          <SelectItem value="AUD">AUD</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                
                <Card className="bg-gray-50 border-gray-200">
                  <CardContent className="p-6">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Transfer fee:</span>
                        <span className="font-bold text-lg">₦{transferFee.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Exchange rate:</span>
                        <span className="font-bold text-lg">1 {recipientCurrency} = ₦{exchangeRate.toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Button 
                  onClick={nextStep} 
                  className="w-full h-10 sm:h-14 text-sm sm:text-lg px-3 py-2 sm:px-4 sm:py-3" 
                  disabled={!amount || parseFloat(amount) <= 0}
                >
                  Continue <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              </div>
            )}

            {/* Step 2: Recipient Details */}
            {step === 2 && (
              <div className="space-y-8">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label htmlFor="first-name" className="text-base font-medium">First Name</Label>
                    <Input id="first-name" placeholder="John" className="h-12" />
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="last-name" className="text-base font-medium">Last Name</Label>
                    <Input id="last-name" placeholder="Doe" className="h-12" />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <Label htmlFor="bank-name" className="text-base font-medium">Bank Name</Label>
                  <Select>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select bank" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="chase">Chase Bank</SelectItem>
                      <SelectItem value="wells">Wells Fargo</SelectItem>
                      <SelectItem value="boa">Bank of America</SelectItem>
                      <SelectItem value="citibank">Citibank</SelectItem>
                      <SelectItem value="td">TD Bank</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-3">
                  <Label htmlFor="account-number" className="text-base font-medium">Account Number</Label>
                  <Input id="account-number" placeholder="1234567890" className="h-12" />
                </div>

                <div className="space-y-3">
                  <Label htmlFor="routing-number" className="text-base font-medium">Routing Number (Optional)</Label>
                  <Input id="routing-number" placeholder="021000021" className="h-12" />
                </div>
                
                <div className="flex space-x-4">
                  <Button variant="outline" onClick={prevStep} className="flex-1 h-10 sm:h-12 text-sm sm:text-lg px-3 py-2 sm:px-4 sm:py-3">
                    Back
                  </Button>
                  <Button onClick={nextStep} className="flex-1 h-10 sm:h-12 text-sm sm:text-lg px-3 py-2 sm:px-4 sm:py-3">
                    Continue <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 3 && (
              <div className="space-y-8">
                <Card className="bg-gray-50 border-gray-200">
                  <CardContent className="p-8">
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground text-lg">You send:</span>
                        <span className="font-bold text-2xl">₦{parseFloat(amount).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground text-lg">Transfer fee:</span>
                        <span className="font-bold text-xl">₦{transferFee.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground text-lg">Total:</span>
                        <span className="font-bold text-xl">₦{(parseFloat(amount) + transferFee).toFixed(2)}</span>
                      </div>
                      <hr className="border-gray-300" />
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground text-lg">Recipient gets:</span>
                        <span className="font-bold text-3xl text-primary">{recipientCurrency} {recipientAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Security Features */}
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                    <Shield className="h-6 w-6 text-green-600" />
                    <div>
                      <p className="font-medium">Secure Transfer</p>
                      <p className="text-sm text-muted-foreground">256-bit encryption</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                    <Clock className="h-6 w-6 text-blue-600" />
                    <div>
                      <p className="font-medium">Fast Delivery</p>
                      <p className="text-sm text-muted-foreground">Same day or next day</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                    <CreditCard className="h-6 w-6 text-purple-600" />
                    <div>
                      <p className="font-medium">Low Fees</p>
                      <p className="text-sm text-muted-foreground">Only 1.5%</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-4">
                  <Button variant="outline" onClick={prevStep} className="flex-1 h-10 sm:h-12 text-sm sm:text-lg px-3 py-2 sm:px-4 sm:py-3">
                    Back
                  </Button>
                  <Button className="flex-1 h-10 sm:h-12 text-sm sm:text-lg px-3 py-2 sm:px-4 sm:py-3 bg-success hover:bg-success/90">
                    Send Money <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SendMoneyFlow;