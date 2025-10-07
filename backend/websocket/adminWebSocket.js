const WebSocket = require('ws');

class AdminWebSocketServer {
  constructor(server) {
    this.server = server;
    this.wss = null;
    this.clients = new Set();
    this.initialize();
  }

  initialize() {
    this.wss = new WebSocket.Server({ 
      server: this.server,
      path: '/ws/admin'
    });

    this.wss.on('connection', (ws, req) => {
      console.log('🔗 New admin WebSocket connection');
      this.clients.add(ws);

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connection',
        payload: { status: 'connected', message: 'Admin WebSocket connected' }
      }));

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          console.log('📨 Admin WebSocket message:', data);
          this.handleMessage(ws, data);
        } catch (error) {
          console.error('❌ Error parsing WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        console.log('🔌 Admin WebSocket disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('❌ Admin WebSocket error:', error);
        this.clients.delete(ws);
      });
    });

    console.log('🚀 Admin WebSocket server initialized on /ws/admin');
  }

  handleMessage(ws, data) {
    // Handle different message types
    switch (data.type) {
      case 'ping':
        ws.send(JSON.stringify({
          type: 'pong',
          payload: { timestamp: new Date().toISOString() }
        }));
        break;
      default:
        console.log('📝 Unhandled message type:', data.type);
    }
  }

  // Broadcast to all connected admin clients
  broadcast(type, payload) {
    const message = JSON.stringify({ type, payload });
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // Send to specific client
  send(client, type, payload) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type, payload }));
    }
  }

  // Broadcast user updates
  broadcastUserUpdate(userData) {
    this.broadcast('users_update', { users: [userData] });
  }

  // Broadcast transaction updates
  broadcastTransactionUpdate(transactionData) {
    this.broadcast('transactions_update', { transactions: [transactionData] });
  }

  // Broadcast KYC updates
  broadcastKYCUpdate(kycData) {
    this.broadcast('kyc_update', kycData);
  }

  // Get connection count
  getConnectionCount() {
    return this.clients.size;
  }

  // Check if any clients are connected
  hasConnections() {
    return this.clients.size > 0;
  }
}

module.exports = AdminWebSocketServer;





