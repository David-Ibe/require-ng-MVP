"use client";
import React from 'react';
import Link from 'next/link';
import BackendStatus from '@/components/BackendStatus';
import './styles.css';

export default function HomePage() {
  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="dashboard-header">
        <div className="dashboard-header-content">
          <h1 className="dashboard-title">Require.ng Admin Dashboard</h1>
                      <div className="dashboard-nav-links">
                        <a 
                          href="http://localhost:8080" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="dashboard-nav-link"
                        >
                          View Frontend App
                        </a>
                        <a 
                          href="http://localhost:5000/api/admin" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="dashboard-nav-link"
                        >
                          Backend API
                        </a>
                      </div>
                      <div className="mt-4">
                        <BackendStatus />
                      </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="dashboard-main-content">
        <div className="dashboard-grid">
          {/* KYC Management */}
          <Link href="/kyc-styled" className="dashboard-card">
            <div className="dashboard-card-content">
              <div className="dashboard-card-icon dashboard-card-icon-blue">
                ✅
              </div>
              <div className="dashboard-card-text">
                <h3 className="dashboard-card-title">KYC Management</h3>
                <p className="dashboard-card-description">Review and approve user verifications</p>
              </div>
            </div>
          </Link>

          {/* User Management */}
          <Link href="/users" className="dashboard-card">
            <div className="dashboard-card-content">
              <div className="dashboard-card-icon dashboard-card-icon-blue">
                👥
              </div>
              <div className="dashboard-card-text">
                <h3 className="dashboard-card-title">User Management</h3>
                <p className="dashboard-card-description">Manage user accounts and permissions</p>
              </div>
            </div>
          </Link>

          {/* Transaction Monitoring */}
          <Link href="/transactions" className="dashboard-card">
            <div className="dashboard-card-content">
              <div className="dashboard-card-icon dashboard-card-icon-orange">
                📊
              </div>
              <div className="dashboard-card-text">
                <h3 className="dashboard-card-title">Transaction Monitoring</h3>
                <p className="dashboard-card-description">Monitor crypto and fiat transactions</p>
              </div>
            </div>
          </Link>

          {/* System Status */}
          <div className="dashboard-card">
            <div className="dashboard-card-content">
              <div className="dashboard-card-icon dashboard-card-icon-green">
                🛡️
              </div>
              <div className="dashboard-card-text">
                <h3 className="dashboard-card-title">System Status</h3>
                <div className="dashboard-system-status">
                  <div className="dashboard-status-item">
                    <div className="dashboard-status-dot"></div>
                    <span className="dashboard-status-text">Backend: Online</span>
                  </div>
                  <div className="dashboard-status-item">
                    <div className="dashboard-status-dot"></div>
                    <span className="dashboard-status-text">Frontend: Online</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="dashboard-card">
            <div className="dashboard-card-content">
              <div className="dashboard-card-icon dashboard-card-icon-purple">
                ⚡
              </div>
              <div className="dashboard-card-text">
                <h3 className="dashboard-card-title">Quick Actions</h3>
                <div className="dashboard-quick-actions">
                  <Link href="/kyc-styled" className="dashboard-quick-action featured">
                    ✨ KYC Management
                  </Link>
                  <Link href="/users" className="dashboard-quick-action">
                    👥 User Management
                  </Link>
                  <Link href="/transactions" className="dashboard-quick-action">
                    📊 Transaction Monitoring
                  </Link>
                  <a 
                    href="http://localhost:8080/profile" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="dashboard-quick-action"
                  >
                    👤 User Profile Page
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Environment Info */}
          <div className="dashboard-card">
            <div className="dashboard-card-content">
              <div className="dashboard-card-icon dashboard-card-icon-red">
                🖥️
              </div>
              <div className="dashboard-card-text">
                <h3 className="dashboard-card-title">Environment</h3>
                <div className="dashboard-env-info">
                  <div className="dashboard-env-item">
                    <span className="dashboard-env-label">Admin Dashboard:</span>
                    <span className="dashboard-env-value green">localhost:3001</span>
                  </div>
                  <div className="dashboard-env-item">
                    <span className="dashboard-env-label">Frontend App:</span>
                    <span className="dashboard-env-value green">localhost:8080</span>
                  </div>
                  <div className="dashboard-env-item">
                    <span className="dashboard-env-label">Backend API:</span>
                    <span className="dashboard-env-value green">localhost:5000</span>
                  </div>
                  <div className="dashboard-env-item">
                    <span className="dashboard-env-label">Environment:</span>
                    <span className="dashboard-env-value yellow">Development</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}