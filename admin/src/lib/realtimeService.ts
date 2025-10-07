// Real-time service for admin dashboard
export class RealtimeService {
  private ws: WebSocket | null = null;
  private reconnectInterval: number = 5000;
  private maxReconnectAttempts: number = 10;
  private reconnectAttempts: number = 0;
  private listeners: Map<string, Function[]> = new Map();
  private isConnected: boolean = false;

  constructor() {
    this.connect();
  }

  private connect() {
    try {
      // Use WebSocket for real-time updates
      const wsUrl = process.env.NODE_ENV === 'production' 
        ? 'wss://your-domain.com/ws/admin'
        : 'ws://localhost:5000/ws/admin';
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('🔗 Admin WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.emit('connection', { status: 'connected' });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 Real-time update received:', data);
          
          // Emit to specific listeners based on type
          this.emit(data.type, data.payload);
          
          // Also emit general updates
          this.emit('update', data);
        } catch (error) {
          console.error('❌ Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('🔌 Admin WebSocket disconnected');
        this.isConnected = false;
        this.emit('connection', { status: 'disconnected' });
        this.reconnect();
      };

      this.ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        console.log('💡 Make sure the backend server is running on localhost:5000');
        this.emit('connection', { status: 'error', error });
      };

    } catch (error) {
      console.error('❌ Failed to create WebSocket connection:', error);
      this.reconnect();
    }
  }

  private reconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('❌ Max reconnection attempts reached, falling back to polling');
      this.startPolling();
      return;
    }

    this.reconnectAttempts++;
    console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
    
    setTimeout(() => {
      this.connect();
    }, this.reconnectInterval);
  }

  private startPolling() {
    console.log('🔄 Starting polling fallback for real-time updates');
    
    // Poll every 5 seconds for updates
    setInterval(() => {
      this.fetchUpdates();
    }, 5000);
  }

  private async fetchUpdates() {
    try {
      // Only fetch if we have valid API endpoints
      // For now, we'll rely on WebSocket connections for real-time updates
      // Polling will only be used as a fallback when WebSocket fails
      console.log('🔄 Polling fallback active - checking for updates');
      
      // You can add actual polling logic here when API endpoints are available
      // For now, we'll just log that polling is active
      
    } catch (error) {
      console.error('❌ Error in polling fallback:', error);
    }
  }

  // Event listener system
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: Function) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      const index = eventListeners.indexOf(callback);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`❌ Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  // Send data to server
  send(type: string, payload: any) {
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify({ type, payload }));
    }
  }

  // Connection status
  getConnectionStatus() {
    return {
      connected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts,
      maxAttempts: this.maxReconnectAttempts
    };
  }

  // Cleanup
  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.listeners.clear();
  }
}

// Singleton instance
export const realtimeService = new RealtimeService();

// React hooks will be in a separate file
