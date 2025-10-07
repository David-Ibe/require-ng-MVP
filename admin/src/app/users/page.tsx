"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useUsersRealtime, useConnectionStatus } from '@/lib/useRealtime';
import './styles.css';

export default function UsersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  
  // Use real-time hook for users data
  const { users, loading, error, setUsers } = useUsersRealtime();
  
  // Connection status for real-time indicator
  const connectionStatus = useConnectionStatus();

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || user.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="status-badge status-active">Active</span>;
      case 'suspended':
        return <span className="status-badge status-suspended">Suspended</span>;
      case 'pending':
        return <span className="status-badge status-pending">Pending</span>;
      default:
        return <span className="status-badge status-inactive">Inactive</span>;
    }
  };

  const getKycBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return <span className="kyc-badge kyc-verified">✅ Verified</span>;
      case 'pending':
        return <span className="kyc-badge kyc-pending">⏳ Pending</span>;
      case 'rejected':
        return <span className="kyc-badge kyc-rejected">❌ Rejected</span>;
      default:
        return <span className="kyc-badge kyc-unverified">❓ Unverified</span>;
    }
  };

  return (
    <div className="kyc-container">
      <div className="kyc-header">
        <div className="kyc-header-content">
          <div>
            <h1 className="kyc-title">User Management</h1>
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
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          <div className="filter-container">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="kyc-loading-container">
            <div className="kyc-loading-spinner"></div>
            <p className="kyc-loading-text">Loading users...</p>
          </div>
        ) : error ? (
          <div className="kyc-error-state">
            <div className="kyc-error-icon">⚠️</div>
            <p className="kyc-error-text">{error}</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="kyc-empty-state">
            <div className="kyc-empty-state-icon">👥</div>
            <p className="kyc-empty-state-text">No users found</p>
            <p className="kyc-empty-state-subtext">Try adjusting your search or filter criteria</p>
          </div>
        ) : (
          <div className="kyc-table-container">
            <table className="kyc-table">
              <thead className="kyc-table-header">
                <tr>
                  <th className="kyc-table-header-cell">User</th>
                  <th className="kyc-table-header-cell">Contact</th>
                  <th className="kyc-table-header-cell">KYC Status</th>
                  <th className="kyc-table-header-cell">Account Status</th>
                  <th className="kyc-table-header-cell">Last Login</th>
                  <th className="kyc-table-header-cell">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user: any) => (
                  <tr key={user.id} className="kyc-table-row">
                    <td className="kyc-table-cell">
                      <div className="user-info">
                        <div className="user-name">{user.first_name} {user.last_name}</div>
                        <div className="user-id">ID: {user.id}</div>
                      </div>
                    </td>
                    <td className="kyc-table-cell">
                      <div className="contact-info">
                        <div className="contact-email">{user.email}</div>
                        <div className="contact-phone">{user.phone_number}</div>
                      </div>
                    </td>
                    <td className="kyc-table-cell">
                      {getKycBadge(user.kyc_status)}
                    </td>
                    <td className="kyc-table-cell">
                      {getStatusBadge(user.status)}
                    </td>
                    <td className="kyc-table-cell">
                      <div className="date-info">
                        {new Date(user.last_login).toLocaleDateString()}
                        <div className="time-info">{new Date(user.last_login).toLocaleTimeString()}</div>
                      </div>
                    </td>
                    <td className="kyc-table-cell">
                      <div className="action-buttons">
                        <Link 
                          href={`/users/${user.id}`} 
                          className="action-button action-view"
                        >
                          View
                        </Link>
                        {user.status === 'active' ? (
                          <button className="action-button action-suspend">
                            Suspend
                          </button>
                        ) : (
                          <button className="action-button action-activate">
                            Activate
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
