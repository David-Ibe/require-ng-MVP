// Demo script to simulate real-time updates for testing
import { realtimeService } from './realtimeService';

export class DemoRealtimeUpdates {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('🎭 Starting demo real-time updates...');
    
    // Simulate updates every 10 seconds
    this.intervalId = setInterval(() => {
      this.simulateUpdate();
    }, 10000);
    
    // Also simulate an immediate update
    setTimeout(() => this.simulateUpdate(), 2000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('🛑 Demo real-time updates stopped');
  }

  private simulateUpdate() {
    const updateTypes = ['users', 'transactions', 'kyc'];
    const randomType = updateTypes[Math.floor(Math.random() * updateTypes.length)];
    
    switch (randomType) {
      case 'users':
        this.simulateUserUpdate();
        break;
      case 'transactions':
        this.simulateTransactionUpdate();
        break;
      case 'kyc':
        this.simulateKYCUpdate();
        break;
    }
  }

  private simulateUserUpdate() {
    const mockUser = {
      id: Math.floor(Math.random() * 1000) + 100,
      email: `user${Math.floor(Math.random() * 1000)}@example.com`,
      first_name: 'Demo',
      last_name: 'User',
      phone_number: `+123456789${Math.floor(Math.random() * 10)}`,
      kyc_status: Math.random() > 0.5 ? 'verified' : 'pending',
      kyc_level: 'basic',
      created_at: new Date().toISOString(),
      last_login: new Date(Date.now() - Math.random() * 86400000).toISOString(),
      status: Math.random() > 0.8 ? 'suspended' : 'active'
    };

    console.log('👤 Simulating user update:', mockUser.email);
    realtimeService.send('users_update', { users: [mockUser] });
  }

  private simulateTransactionUpdate() {
    const types = ['buy', 'sell', 'withdrawal'];
    const currencies = ['BTC', 'ETH', 'USDT', 'NGN'];
    const statuses = ['completed', 'pending', 'processing'];
    
    const mockTransaction = {
      id: `TXN${Math.floor(Math.random() * 10000)}`,
      user_id: Math.floor(Math.random() * 10) + 1,
      user_email: `user${Math.floor(Math.random() * 10)}@example.com`,
      type: types[Math.floor(Math.random() * types.length)],
      currency: currencies[Math.floor(Math.random() * currencies.length)],
      amount: (Math.random() * 10).toFixed(4),
      ngn_amount: (Math.random() * 5000000).toLocaleString(),
      status: statuses[Math.floor(Math.random() * statuses.length)],
      created_at: new Date().toISOString(),
      network: currencies[Math.floor(Math.random() * currencies.length)].toLowerCase()
    };

    console.log('💱 Simulating transaction update:', mockTransaction.id);
    realtimeService.send('transactions_update', { transactions: [mockTransaction] });
  }

  private simulateKYCUpdate() {
    const actions = ['new_submission', 'approved', 'rejected'];
    const action = actions[Math.floor(Math.random() * actions.length)];
    
    const mockKYCUpdate = {
      kycAction: {
        userId: Math.floor(Math.random() * 10) + 1,
        action: action === 'new_submission' ? 'submitted' : action,
        reason: action === 'rejected' ? 'Incomplete documentation' : undefined
      },
      newSubmissions: action === 'new_submission' ? [{
        id: Math.floor(Math.random() * 1000) + 100,
        email: `newuser${Math.floor(Math.random() * 1000)}@example.com`,
        first_name: 'New',
        last_name: 'User',
        kyc_submitted_at: new Date().toISOString(),
        kyc_personal_info: {
          first_name: 'New',
          last_name: 'User',
          date_of_birth: '1990-01-01',
          address: '123 Demo Street'
        }
      }] : undefined,
      timestamp: new Date().toISOString()
    };

    console.log('📋 Simulating KYC update:', action);
    realtimeService.send('kyc_update', mockKYCUpdate);
  }

  // Manual trigger for testing
  triggerUserUpdate() {
    this.simulateUserUpdate();
  }

  triggerTransactionUpdate() {
    this.simulateTransactionUpdate();
  }

  triggerKYCUpdate() {
    this.simulateKYCUpdate();
  }
}

// Singleton instance
export const demoRealtimeUpdates = new DemoRealtimeUpdates();

// Demo updates are now disabled - only real activities are tracked
// Auto-start removed to prevent fake data generation
