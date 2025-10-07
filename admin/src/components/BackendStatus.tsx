"use client";
import React, { useState, useEffect } from 'react';

export default function BackendStatus() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const checkBackendStatus = async () => {
    try {
      setStatus('checking');
      const response = await fetch('http://localhost:5000/health', {
        method: 'GET',
        mode: 'cors',
      });
      
      if (response.ok) {
        setStatus('online');
      } else {
        setStatus('offline');
      }
    } catch (error) {
      console.error('Backend health check failed:', error);
      setStatus('offline');
    } finally {
      setLastChecked(new Date());
    }
  };

  useEffect(() => {
    checkBackendStatus();
    // Check every 30 seconds
    const interval = setInterval(checkBackendStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = () => {
    switch (status) {
      case 'online': return 'text-green-600';
      case 'offline': return 'text-red-600';
      case 'checking': return 'text-yellow-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'online': return 'Backend Online';
      case 'offline': return 'Backend Offline';
      case 'checking': return 'Checking...';
      default: return 'Unknown';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'online': return '🟢';
      case 'offline': return '🔴';
      case 'checking': return '🟡';
      default: return '⚪';
    }
  };

  return (
    <div className="backend-status">
      <div className="flex items-center gap-2">
        <span className="text-lg">{getStatusIcon()}</span>
        <span className={`font-medium ${getStatusColor()}`}>
          {getStatusText()}
        </span>
        <button
          onClick={checkBackendStatus}
          className="text-xs text-blue-600 hover:text-blue-800 underline"
          disabled={status === 'checking'}
        >
          {status === 'checking' ? 'Checking...' : 'Refresh'}
        </button>
      </div>
      
      {lastChecked && (
        <div className="text-xs text-gray-500 mt-1">
          Last checked: {lastChecked.toLocaleTimeString()}
        </div>
      )}
      
      {status === 'offline' && (
        <div className="text-xs text-red-600 mt-1">
          💡 Start the backend server: <code className="bg-gray-100 px-1 rounded">cd backend && node server.js</code>
        </div>
      )}
    </div>
  );
}





