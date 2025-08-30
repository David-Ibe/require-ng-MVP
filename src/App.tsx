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
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import SendMoney from "./pages/SendMoney";
import TransactionSuccess from "./pages/TransactionSuccess";
import Rates from "./pages/Rates";
import LiveCryptoRates from "./pages/LiveCryptoRates";
import FAQ from "./pages/FAQ";
import CurrencyConverter from "./pages/CurrencyConverter";
import HowItWorks from "./pages/HowItWorks";
import Blog from "./pages/Blog";
import SellCrypto from "./pages/SellCrypto";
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
            <BrowserRouter>
              <ScrollToTop />
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } />
                <Route path="/signin" element={<SignIn />} />
                <Route path="/signup" element={<SignUp />} />
                <Route path="/send-money" element={<SendMoney />} />
                <Route path="/transaction-success" element={<TransactionSuccess />} />
                <Route path="/rates" element={<Rates />} />
                <Route path="/live-crypto-rates" element={<LiveCryptoRates />} />
                <Route path="/help" element={<FAQ />} />
                <Route path="/currency-converter" element={<CurrencyConverter />} />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/crypto" element={<SellCrypto />} />
                <Route path="/sell-crypto" element={<SellCrypto />} />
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
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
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
