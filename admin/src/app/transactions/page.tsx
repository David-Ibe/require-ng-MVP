"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTransactionsRealtime, useConnectionStatus } from '@/lib/useRealtime';
import './styles.css';

export default function TransactionsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Use real-time hook for transactions data
  const { transactions, loading, error, setTransactions } = useTransactionsRealtime();
  
  // Connection status for real-time indicator
  const connectionStatus = useConnectionStatus();

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.user_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.currency.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || transaction.type === filterType;
    const matchesStatus = filterStatus === 'all' || transaction.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="status-badge status-completed">✅ Completed</span>;
      case 'pending':
        return <span className="status-badge status-pending">⏳ Pending</span>;
      case 'failed':
        return <span className="status-badge status-failed">❌ Failed</span>;
      case 'processing':
        return <span className="status-badge status-processing">🔄 Processing</span>;
      default:
        return <span className="status-badge status-unknown">❓ Unknown</span>;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'buy':
        return <span className="type-badge type-buy">📈 Buy</span>;
      case 'sell':
        return <span className="type-badge type-sell">📉 Sell</span>;
      case 'withdrawal':
        return <span className="type-badge type-withdrawal">💸 Withdraw</span>;
      case 'deposit':
        return <span className="type-badge type-deposit">💰 Deposit</span>;
      default:
        return <span className="type-badge type-other">🔄 Other</span>;
    }
  };

  const getCurrencyIcon = (currency: string) => {
    switch (currency) {
      case 'BTC':
        return '₿';
      case 'ETH':
        return 'Ξ';
      case 'USDT':
        return '₮';
      case 'BNB':
        return 'B';
      case 'NGN':
        return '₦';
      default:
        return '💱';
    }
  };

  return (
    <div className="kyc-container">
      <div className="kyc-header">
        <div className="kyc-header-content">
          <div>
            <h1 className="kyc-title">Transaction Monitoring</h1>
            <div className="realtime-indicator">
              <div className={`connection-dot ${connectionStatus.connected ? 'connected' : 'disconnected'}`}></div>
              <span className="connection-text">
                {connectionStatus.connected ? 'Live Updates' : 'Offline Mode'}
              </span>
            </div>
          </div>
          <div>
            <Link href="/" className="kyc-nav-link">Back to Dashboard</Link>
          </div>
        </div>
      </div>

      <div className="kyc-main-content">
        {/* Filters */}
        <div className="filters-container">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search by transaction ID, user email, or currency..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          <div className="filter-container">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Types</option>
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="deposit">Deposit</option>
            </select>
          </div>
          <div className="filter-container">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="processing">Processing</option>
            </select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="summary-cards">
          <div className="summary-card">
            <div className="summary-icon">💰</div>
            <div className="summary-content">
              <div className="summary-title">Total Volume</div>
              <div className="summary-value">₦{transactions.reduce((sum, t) => sum + (parseFloat(t.ngn_value?.replace(/,/g, '') || '0')), 0).toLocaleString()}</div>
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-icon">📊</div>
            <div className="summary-content">
              <div className="summary-title">Total Transactions</div>
              <div className="summary-value">{transactions.length}</div>
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-icon">✅</div>
            <div className="summary-content">
              <div className="summary-title">Completed</div>
              <div className="summary-value">{transactions.filter(t => t.status === 'completed').length}</div>
            </div>
          </div>
          <div className="summary-card">
            <div className="summary-icon">⏳</div>
            <div className="summary-content">
              <div className="summary-title">Pending</div>
              <div className="summary-value">{transactions.filter(t => t.status === 'pending').length}</div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="kyc-loading-container">
            <div className="kyc-loading-spinner"></div>
            <p className="kyc-loading-text">Loading transactions...</p>
          </div>
        ) : error ? (
          <div className="kyc-error-state">
            <div className="kyc-error-icon">⚠️</div>
            <p className="kyc-error-text">{error}</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="kyc-empty-state">
            <div className="kyc-empty-state-icon">📊</div>
            <p className="kyc-empty-state-text">No transactions found</p>
            <p className="kyc-empty-state-subtext">Try adjusting your search or filter criteria</p>
          </div>
        ) : (
          <div className="kyc-table-container">
            <table className="kyc-table">
              <thead className="kyc-table-header">
                <tr>
                  <th className="kyc-table-header-cell">Transaction</th>
                  <th className="kyc-table-header-cell">User</th>
                  <th className="kyc-table-header-cell">Type</th>
                  <th className="kyc-table-header-cell">Amount</th>
                  <th className="kyc-table-header-cell">Status</th>
                  <th className="kyc-table-header-cell">Date</th>
                  <th className="kyc-table-header-cell">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((transaction: any) => (
                  <tr key={transaction.id} className="kyc-table-row">
                    <td className="kyc-table-cell">
                      <div className="transaction-info">
                        <div className="transaction-id">{transaction.id}</div>
                        <div className="transaction-network">{transaction.network}</div>
                      </div>
                    </td>
                    <td className="kyc-table-cell">
                      <div className="user-info">
                        <div className="user-email">{transaction.user_email}</div>
                        <div className="user-id">ID: {transaction.user_id}</div>
                      </div>
                    </td>
                    <td className="kyc-table-cell">
                      {getTypeBadge(transaction.type)}
                    </td>
                    <td className="kyc-table-cell">
                      <div className="amount-info">
                        <div className="crypto-amount">
                          <span className="currency-icon">{getCurrencyIcon(transaction.currency)}</span>
                          {transaction.amount} {transaction.currency}
                        </div>
                        <div className="ngn-amount">₦{transaction.ngn_amount}</div>
                      </div>
                    </td>
                    <td className="kyc-table-cell">
                      {getStatusBadge(transaction.status)}
                    </td>
                    <td className="kyc-table-cell">
                      <div className="date-info">
                        {new Date(transaction.created_at).toLocaleDateString()}
                        <div className="time-info">{new Date(transaction.created_at).toLocaleTimeString()}</div>
                      </div>
                    </td>
                    <td className="kyc-table-cell">
                      <div className="action-buttons">
                        <Link 
                          href={`/transactions/${transaction.id}`} 
                          className="action-button action-view"
                        >
                          View
                        </Link>
                        {transaction.status === 'pending' && (
                          <button className="action-button action-process">
                            Process
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
