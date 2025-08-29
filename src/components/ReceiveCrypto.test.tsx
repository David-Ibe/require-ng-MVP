import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ReceiveCrypto from './ReceiveCrypto';

// Mock the toast function
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(),
  },
});

const mockWallets = [
  {
    id: '1',
    cryptoType: 'ETH',
    address: '0x1234567890abcdef1234567890abcdef12345678',
    network: 'ethereum',
    balance: '1.5',
    lastUpdated: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    cryptoType: 'BTC',
    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    network: 'bitcoin',
    balance: '0.05',
    lastUpdated: '2024-01-01T00:00:00Z'
  }
];

const mockFormatCurrency = (amount: number, currency: string) => {
  return `${amount} ${currency}`;
};

describe('ReceiveCrypto Component', () => {
  it('renders currency selector with all wallets', () => {
    render(
      <ReceiveCrypto 
        wallets={mockWallets}
        onBack={jest.fn()}
        formatCurrency={mockFormatCurrency}
      />
    );

    expect(screen.getByText('Select Cryptocurrency')).toBeInTheDocument();
    expect(screen.getByText('ETH')).toBeInTheDocument();
    expect(screen.getByText('BTC')).toBeInTheDocument();
  });

  it('displays network warning for selected currency', () => {
    render(
      <ReceiveCrypto 
        wallets={mockWallets}
        onBack={jest.fn()}
        formatCurrency={mockFormatCurrency}
      />
    );

    expect(screen.getByText(/This address accepts ETH and all ERC-20 tokens/)).toBeInTheDocument();
  });

  it('shows QR code for selected wallet address', () => {
    render(
      <ReceiveCrypto 
        wallets={mockWallets}
        onBack={jest.fn()}
        formatCurrency={mockFormatCurrency}
      />
    );

    expect(screen.getByText('0x1234567890abcdef1234567890abcdef12345678')).toBeInTheDocument();
  });

  it('calls onBack when back button is clicked', () => {
    const mockOnBack = jest.fn();
    render(
      <ReceiveCrypto 
        wallets={mockWallets}
        onBack={mockOnBack}
        formatCurrency={mockFormatCurrency}
      />
    );

    fireEvent.click(screen.getByText('Back'));
    expect(mockOnBack).toHaveBeenCalled();
  });
});
