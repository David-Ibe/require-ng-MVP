import { useEffect, useState } from 'react';
import { realtimeService } from './realtimeService';
import { notificationService } from './notifications';
import { adminApi } from './api';

// React hook for real-time updates
export function useRealtime(event: string, callback?: Function, deps: any[] = []) {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const handleUpdate = (updateData: any) => {
      setData(updateData);
      if (callback) {
        callback(updateData);
      }
    };

    realtimeService.on(event, handleUpdate);

    return () => {
      realtimeService.off(event, handleUpdate);
    };
  }, deps);

  return data;
}

// Connection status hook
export function useConnectionStatus() {
  const [status, setStatus] = useState(realtimeService.getConnectionStatus());

  useEffect(() => {
    const handleConnectionChange = () => {
      setStatus(realtimeService.getConnectionStatus());
    };

    realtimeService.on('connection', handleConnectionChange);

    return () => {
      realtimeService.off('connection', handleConnectionChange);
    };
  }, []);

  return status;
}

// Hook for users data with real-time updates
export function useUsersRealtime() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial fetch
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        // Real API call to fetch users
        const { data } = await adminApi.get('/users');
        setUsers(data.data?.users || []);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch users:', err);
        setError('Failed to fetch users. Make sure the backend server is running on localhost:5000');
        setUsers([]); // Set empty array on error
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Listen for real-time updates
  useEffect(() => {
    const handleUsersUpdate = (updateData: any) => {
      console.log('🔄 Real-time users update:', updateData);
      setUsers(prevUsers => {
        // Update existing users or add new ones
        const updatedUsers = [...prevUsers];
        updateData.users?.forEach((newUser: any) => {
          const existingIndex = updatedUsers.findIndex(u => u.id === newUser.id);
          if (existingIndex >= 0) {
            updatedUsers[existingIndex] = { ...updatedUsers[existingIndex], ...newUser };
          } else {
            updatedUsers.push(newUser);
          }
        });
        return updatedUsers;
      });
      
      // Show notification for user updates
      updateData.users?.forEach((user: any) => {
        notificationService.notifyUserUpdate(user);
      });
    };

    realtimeService.on('users_update', handleUsersUpdate);

    return () => {
      realtimeService.off('users_update', handleUsersUpdate);
    };
  }, []);

  return { users, loading, error, setUsers };
}

// Hook for transactions data with real-time updates
export function useTransactionsRealtime() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial fetch
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        // Real API call to fetch transactions
        const { data } = await adminApi.get('/transactions');
        setTransactions(data.data?.transactions || []);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch transactions:', err);
        setError('Failed to fetch transactions. Make sure the backend server is running on localhost:5000');
        setTransactions([]); // Set empty array on error
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, []);

  // Listen for real-time updates
  useEffect(() => {
    const handleTransactionsUpdate = (updateData: any) => {
      console.log('🔄 Real-time transactions update:', updateData);
      setTransactions(prevTransactions => {
        // Update existing transactions or add new ones
        const updatedTransactions = [...prevTransactions];
        updateData.transactions?.forEach((newTransaction: any) => {
          const existingIndex = updatedTransactions.findIndex(t => t.id === newTransaction.id);
          if (existingIndex >= 0) {
            updatedTransactions[existingIndex] = { ...updatedTransactions[existingIndex], ...newTransaction };
          } else {
            updatedTransactions.unshift(newTransaction); // Add new transactions to the top
          }
        });
        return updatedTransactions;
      });
      
      // Show notification for transaction updates
      updateData.transactions?.forEach((transaction: any) => {
        notificationService.notifyTransactionUpdate(transaction);
      });
    };

    realtimeService.on('transactions_update', handleTransactionsUpdate);

    return () => {
      realtimeService.off('transactions_update', handleTransactionsUpdate);
    };
  }, []);

  return { transactions, loading, error, setTransactions };
}

// Hook for KYC data with real-time updates
export function useKYCRealtime() {
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial fetch
  useEffect(() => {
    const fetchPendingKYC = async () => {
      try {
        setLoading(true);
        // Real API call to fetch pending KYC
        const { data } = await adminApi.get('/kyc/pending');
        setPendingUsers(data.data || []);
        setError(null);
      } catch (err: any) {
        console.error('Failed to fetch pending KYC:', err);
        if (err?.response?.status === 401) {
          setError('Unauthorized. Please sign in to the admin dashboard to view KYC.');
        } else {
          setError('Failed to fetch pending KYC. Make sure the backend server is running on localhost:5000');
        }
        setPendingUsers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPendingKYC();
  }, []);

  // Listen for real-time updates
  useEffect(() => {
    const handleKYCUpdate = (updateData: any) => {
      console.log('🔄 Real-time KYC update:', updateData);
      setPendingUsers(prevUsers => {
        // Handle KYC status changes
        if (updateData.kycAction) {
          const { userId, action } = updateData.kycAction;
          if (action === 'approved' || action === 'rejected') {
            // Remove from pending list
            return prevUsers.filter(user => user.id !== userId);
          }
        }
        
        // Add new pending KYC submissions
        if (updateData.newSubmissions) {
          return [...updateData.newSubmissions, ...prevUsers];
        }
        
        return prevUsers;
      });
      
      // Show notification for KYC updates
      notificationService.notifyKYCUpdate(updateData);
    };

    realtimeService.on('kyc_update', handleKYCUpdate);

    return () => {
      realtimeService.off('kyc_update', handleKYCUpdate);
    };
  }, []);

  return { pendingUsers, loading, error, setPendingUsers };
}
