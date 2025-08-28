import React from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import DigitalWallet from '@/components/DigitalWallet';
import { useScrollToTop } from '@/hooks';

const Wallet = () => {
  useScrollToTop();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="pt-16">
        <DigitalWallet />
      </main>
      <Footer />
    </div>
  );
};

export default Wallet;
