import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RealTimeRatesProvider } from "@/contexts/RealTimeRatesContext";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import KYCProtectedRoute from "@/components/KYCProtectedRoute";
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
import ProfilePage from "./pages/ProfilePage";
import EditProfile from "./pages/EditProfile";
import ChangePassword from "./pages/ChangePassword";
import WithdrawCrypto from "./pages/WithdrawCrypto";
// PayMerchant removed in MVP
import CrossBorderSend from "./pages/CrossBorderSend";
import CrossBorderDeposit from "./pages/CrossBorderDeposit";
import BuyCrypto from "./pages/BuyCrypto";
import DepositCrypto from "./pages/DepositCrypto";
import SellCrypto from "./pages/SellCrypto";
import SendCrypto from "./pages/SendCrypto";
import SendBitcoin from "./pages/SendBitcoin";
import SwapCrypto from "./pages/SwapCrypto";
import PaymentCallback from "./pages/PaymentCallback";
import NotFound from "./pages/NotFound";
import KYC from "./pages/KYC";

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
                <Route path="/live-crypto-rates" element={<Rates />} />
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
                    <ProfilePage />
                  </ProtectedRoute>
                } />
                <Route path="/edit-profile" element={
                  <ProtectedRoute>
                    <EditProfile />
                  </ProtectedRoute>
                } />
                <Route path="/change-password" element={
                  <ProtectedRoute>
                    <ChangePassword />
                  </ProtectedRoute>
                } />
                <Route path="/withdraw-crypto" element={
                  <ProtectedRoute>
                    <KYCProtectedRoute requiredLevel="basic">
                      <WithdrawCrypto />
                    </KYCProtectedRoute>
                  </ProtectedRoute>
                } />
                {false && <Route path="/pay-merchant" element={<div />} />}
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
                    <KYCProtectedRoute requiredLevel="basic">
                      <SellCrypto />
                    </KYCProtectedRoute>
                  </ProtectedRoute>
                } />
                <Route path="/send-crypto" element={
                  <ProtectedRoute>
                    <KYCProtectedRoute requiredLevel="basic">
                      <SendCrypto />
                    </KYCProtectedRoute>
                  </ProtectedRoute>
                } />
                <Route path="/send-bitcoin" element={
                  <ProtectedRoute>
                    <KYCProtectedRoute requiredLevel="basic">
                      <SendBitcoin />
                    </KYCProtectedRoute>
                  </ProtectedRoute>
                } />
                <Route path="/swap-crypto" element={
                  <ProtectedRoute>
                    <SwapCrypto />
                  </ProtectedRoute>
                } />
                <Route path="/payment/callback" element={<PaymentCallback />} />
                <Route path="/kyc" element={
                  <ProtectedRoute>
                    <KYC />
                  </ProtectedRoute>
                } />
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
