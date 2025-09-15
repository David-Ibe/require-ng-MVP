import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RealTimeRatesProvider } from "@/contexts/RealTimeRatesContext";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import ScrollToTop from "@/components/ScrollToTop";
import ChatBot from "@/components/ChatBot";

import ErrorBoundary from "@/components/ErrorBoundary";
import DemoBanner from "@/components/DemoBanner";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import SendMoney from "./pages/SendMoney";

import SwapInterface from "./pages/SwapInterface";
import TransactionSuccess from "./pages/TransactionSuccess";
import Rates from "./pages/Rates";
import LiveCryptoRates from "./pages/LiveCryptoRates";
import FAQ from "./pages/FAQ";
import CurrencyConverter from "./pages/CurrencyConverter";
import HowItWorks from "./pages/HowItWorks";
import Blog from "./pages/Blog";

import ContinueTransaction from "./pages/ContinueTransaction";
import HelpCenter from "./pages/HelpCenter";
import ContactUs from "./pages/ContactUs";
import FeesLimits from "./pages/FeesLimits";
import Security from "./pages/Security";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import Compliance from "./pages/Compliance";
import About from "./pages/About";
import Wallet from "./pages/Wallet";
import Transactions from "./pages/Transactions";
import Profile from "./pages/Profile";
import WithdrawCrypto from "./pages/WithdrawCrypto";
import PayMerchant from "./pages/PayMerchant";
import CrossBorderSend from "./pages/CrossBorderSend";
import CrossBorderDeposit from "./pages/CrossBorderDeposit";
import Wallets from "./pages/Wallets";
import BuyCrypto from "./pages/BuyCrypto";
import DepositCrypto from "./pages/DepositCrypto";
import SellCrypto from "./pages/SellCrypto";
import SendCrypto from "./pages/SendCrypto";
import SwapCrypto from "./pages/SwapCrypto";
import PaymentCallback from "./pages/PaymentCallback";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RealTimeRatesProvider>
            <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <ScrollToTop />
              {/* TEMPORARY: Demo mode banner */}
              {(window.location.search.includes('demo=true') || window.location.pathname.includes('/demo')) && <DemoBanner />}
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } />
                <Route path="/signin" element={<SignIn />} />
                <Route path="/signup" element={<SignUp />} />
                <Route path="/send-money" element={
                  <ProtectedRoute>
                    <SendMoney />
                  </ProtectedRoute>
                } />

                <Route path="/swap" element={
                  <ProtectedRoute>
                    <SwapInterface />
                  </ProtectedRoute>
                } />
                <Route path="/transaction-success" element={<TransactionSuccess />} />
                <Route path="/rates" element={<Rates />} />
                <Route path="/live-crypto-rates" element={<LiveCryptoRates />} />
                <Route path="/help" element={<FAQ />} />
                <Route path="/currency-converter" element={<CurrencyConverter />} />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/blog" element={<Blog />} />

                <Route path="/continue-transaction" element={<ContinueTransaction />} />
                <Route path="/help-center" element={<HelpCenter />} />
                <Route path="/contact" element={<ContactUs />} />
                <Route path="/fees" element={<FeesLimits />} />
                <Route path="/security" element={<Security />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/compliance" element={<Compliance />} />
                <Route path="/about" element={<About />} />
                <Route path="/wallet" element={
                  <ProtectedRoute>
                    <Wallet />
                  </ProtectedRoute>
                } />
                <Route path="/transactions" element={
                  <ProtectedRoute>
                    <Transactions />
                  </ProtectedRoute>
                } />
                <Route path="/profile" element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                } />
                <Route path="/withdraw-crypto" element={
                  <ProtectedRoute>
                    <WithdrawCrypto />
                  </ProtectedRoute>
                } />
                <Route path="/pay-merchant" element={
                  <ProtectedRoute>
                    <PayMerchant />
                  </ProtectedRoute>
                } />
                <Route path="/cross-border-send" element={
                  <ProtectedRoute>
                    <CrossBorderSend />
                  </ProtectedRoute>
                } />
                                  <Route path="/cross-border-deposit" element={
                  <ProtectedRoute>
                    <CrossBorderDeposit />
                  </ProtectedRoute>
                } />
                <Route path="/wallets" element={
                  <ProtectedRoute>
                    <Wallets />
                  </ProtectedRoute>
                } />
                <Route path="/buy-crypto" element={
                  <ProtectedRoute>
                    <BuyCrypto />
                  </ProtectedRoute>
                } />
                <Route path="/deposit-crypto" element={
                  <ProtectedRoute>
                    <DepositCrypto />
                  </ProtectedRoute>
                } />
                <Route path="/sell-crypto" element={
                  <ProtectedRoute>
                    <SellCrypto />
                  </ProtectedRoute>
                } />
                <Route path="/send-crypto" element={
                  <ProtectedRoute>
                    <SendCrypto />
                  </ProtectedRoute>
                } />
                <Route path="/swap-crypto" element={
                  <ProtectedRoute>
                    <SwapCrypto />
                  </ProtectedRoute>
                } />
                <Route path="/payment/callback" element={<PaymentCallback />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              <ChatBot />
            </BrowserRouter>
            </TooltipProvider>
        </RealTimeRatesProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
