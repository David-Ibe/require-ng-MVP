// Simple notification system for admin dashboard
export interface Notification {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  duration?: number;
}

class NotificationService {
  private notifications: Notification[] = [];
  private listeners: ((notifications: Notification[]) => void)[] = [];

  addNotification(notification: Omit<Notification, 'id' | 'timestamp'>) {
    const newNotification: Notification = {
      ...notification,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date()
    };

    this.notifications.unshift(newNotification);
    
    // Limit to 10 notifications
    if (this.notifications.length > 10) {
      this.notifications = this.notifications.slice(0, 10);
    }

    this.notifyListeners();

    // Auto-remove after duration (default 5 seconds)
    const duration = notification.duration || 5000;
    setTimeout(() => {
      this.removeNotification(newNotification.id);
    }, duration);

    return newNotification.id;
  }

  removeNotification(id: string) {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.notifyListeners();
  }

  clearAll() {
    this.notifications = [];
    this.notifyListeners();
  }

  getNotifications(): Notification[] {
    return [...this.notifications];
  }

  subscribe(callback: (notifications: Notification[]) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(callback => {
      try {
        callback([...this.notifications]);
      } catch (error) {
        console.error('Error in notification listener:', error);
      }
    });
  }

  // Helper methods for different notification types
  success(title: string, message: string, duration?: number) {
    return this.addNotification({ type: 'success', title, message, duration });
  }

  info(title: string, message: string, duration?: number) {
    return this.addNotification({ type: 'info', title, message, duration });
  }

  warning(title: string, message: string, duration?: number) {
    return this.addNotification({ type: 'warning', title, message, duration });
  }

  error(title: string, message: string, duration?: number) {
    return this.addNotification({ type: 'error', title, message, duration });
  }

  // Real-time update notifications
  notifyUserUpdate(userData: any) {
    this.info(
      'User Updated',
      `User ${userData.email} status changed to ${userData.status}`,
      3000
    );
  }

  notifyTransactionUpdate(transactionData: any) {
    this.info(
      'Transaction Updated',
      `Transaction ${transactionData.id} status changed to ${transactionData.status}`,
      3000
    );
  }

  notifyKYCUpdate(kycData: any) {
    if (kycData.kycAction?.action === 'approved') {
      this.success(
        'KYC Approved',
        `User ${kycData.kycAction.userId} KYC verification approved`,
        4000
      );
    } else if (kycData.kycAction?.action === 'rejected') {
      this.warning(
        'KYC Rejected',
        `User ${kycData.kycAction.userId} KYC verification rejected`,
        4000
      );
    } else if (kycData.newSubmissions?.length > 0) {
      this.info(
        'New KYC Submission',
        `${kycData.newSubmissions.length} new KYC submission(s) received`,
        3000
      );
    }
  }
}

export const notificationService = new NotificationService();





