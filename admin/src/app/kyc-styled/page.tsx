"use client";
import React, { useEffect, useState } from 'react';
import { useKYCRealtime, useConnectionStatus } from '@/lib/useRealtime';
import { loginAdmin } from '@/lib/api';
import './styles.css';

export default function StyledKYCPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  
  // Use real-time hook for KYC data
  const { pendingUsers, loading, error, setPendingUsers } = useKYCRealtime();
  
  // Connection status for real-time indicator
  const connectionStatus = useConnectionStatus();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const res = await loginAdmin(email, password);
      if (res && (res.success || res.token || res.user)) {
        setIsLoggedIn(true);
      }
    } catch (error) {
      alert('Login failed. Please verify your credentials and backend availability.');
    } finally {
      setLoginLoading(false);
    }
  };


  if (!isLoggedIn) {
    return (
      <div className="kyc-login-container">
        <div className="kyc-login-card">
          <div className="kyc-login-header">
            <div className="kyc-login-logo">R</div>
            <h2 className="kyc-login-title">Admin Login</h2>
            <p className="kyc-login-subtitle">Sign in to manage KYC submissions</p>
          </div>

          <form className="kyc-login-form" onSubmit={handleLogin}>
            <div className="kyc-login-input-group">
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="kyc-login-input"
                required
                disabled={loginLoading}
              />
            </div>
            
            <div className="kyc-login-input-group">
              <div className="kyc-login-password-container">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="kyc-login-input"
                  required
                  disabled={loginLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="kyc-login-password-toggle"
                  disabled={loginLoading}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="kyc-login-button"
            >
              {loginLoading ? (
                <>
                  <div className="kyc-login-spinner"></div>
                  Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="kyc-login-footer">
            <div className="kyc-login-demo">
              Demo: admin@require.ng / admin123
            </div>
            <a href="/" className="kyc-login-link">
              Back to Dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="kyc-container">
      <div className="kyc-header">
        <div className="kyc-header-content">
          <div>
            <h1 className="kyc-title">KYC Management</h1>
            <div className="realtime-indicator">
              <div className={`connection-dot ${connectionStatus.connected ? 'connected' : 'disconnected'}`}></div>
              <span className="connection-text">
                {connectionStatus.connected ? 'Live Updates' : 'Offline Mode'}
              </span>
            </div>
          </div>
          <div>
            <a href="/" className="kyc-nav-link">Back to Dashboard</a>
          </div>
        </div>
      </div>

      <div className="kyc-main-content">
        {loading ? (
          <div className="kyc-loading-container">
            <div className="kyc-loading-spinner"></div>
            <p className="kyc-loading-text">Loading pending KYC submissions...</p>
          </div>
        ) : error ? (
          <div className="kyc-error-state">
            <div className="kyc-error-icon">⚠️</div>
            <p className="kyc-error-text">{error}</p>
          </div>
        ) : pendingUsers.length === 0 ? (
          <div className="kyc-empty-state">
            <div className="kyc-empty-state-icon">📋</div>
            <p className="kyc-empty-state-text">No pending KYC submissions</p>
            <p className="kyc-empty-state-subtext">All KYC submissions have been processed</p>
          </div>
        ) : (
          <div className="kyc-table-container">
            <table className="kyc-table">
              <thead className="kyc-table-header">
                <tr>
                  <th className="kyc-table-header-cell">User ID</th>
                  <th className="kyc-table-header-cell">Email</th>
                  <th className="kyc-table-header-cell">Submitted At</th>
                  <th className="kyc-table-header-cell">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingUsers.map((user: any) => (
                  <tr key={user.id} className="kyc-table-row">
                    <td className="kyc-table-cell kyc-table-cell-id">
                      {user.id}
                    </td>
                    <td className="kyc-table-cell kyc-table-cell-email">
                      {user.email}
                    </td>
                    <td className="kyc-table-cell kyc-table-cell-date">
                      {new Date(user.kyc_submitted_at).toLocaleString()}
                    </td>
                    <td className="kyc-table-cell">
                      <a 
                        href={`/kyc/review/${user.id}`} 
                        className="kyc-review-link"
                      >
                        Review
                      </a>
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
