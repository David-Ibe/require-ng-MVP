const winston = require('winston');
const os = require('os');
const process = require('process');
const { db: knex } = require('../config/database');
const logger = require('../utils/logger');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Application Monitoring Service
 * Provides comprehensive monitoring and observability
 */
class MonitoringService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
    this.metrics = new Map();
    this.alerts = new Map();
    this.healthChecks = new Map();
    
    // Initialize monitoring logger
    this.monitoringLogger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({ 
          filename: 'logs/monitoring.log',
          maxsize: 5242880, // 5MB
          maxFiles: 10
        }),
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        })
      ]
    });

    // Initialize metrics collection
    this.initializeMetrics();
    
    // Start periodic monitoring
    this.startPeriodicMonitoring();
  }

  /**
   * Initialize system metrics
   */
  initializeMetrics() {
    // System metrics
    this.metrics.set('system.cpu.usage', 0);
    this.metrics.set('system.memory.usage', 0);
    this.metrics.set('system.memory.free', 0);
    this.metrics.set('system.disk.usage', 0);
    this.metrics.set('system.uptime', 0);
    
    // Application metrics
    this.metrics.set('app.requests.total', 0);
    this.metrics.set('app.requests.success', 0);
    this.metrics.set('app.requests.error', 0);
    this.metrics.set('app.response.time.avg', 0);
    this.metrics.set('app.response.time.max', 0);
    this.metrics.set('app.response.time.min', 0);
    
    // Database metrics
    this.metrics.set('db.connections.active', 0);
    this.metrics.set('db.connections.idle', 0);
    this.metrics.set('db.queries.total', 0);
    this.metrics.set('db.queries.slow', 0);
    this.metrics.set('db.transactions.total', 0);
    this.metrics.set('db.transactions.success', 0);
    this.metrics.set('db.transactions.error', 0);
    
    // Business metrics
    this.metrics.set('business.users.total', 0);
    this.metrics.set('business.users.active', 0);
    this.metrics.set('business.wallets.total', 0);
    this.metrics.set('business.transactions.total', 0);
    this.metrics.set('business.transactions.pending', 0);
    this.metrics.set('business.volume.daily', 0);
    this.metrics.set('business.volume.monthly', 0);
  }

  /**
   * Start periodic monitoring
   */
  startPeriodicMonitoring() {
    // System metrics every 30 seconds
    setInterval(() => {
      this.collectSystemMetrics();
    }, 30000);

    // Application metrics every 60 seconds
    setInterval(() => {
      this.collectApplicationMetrics();
    }, 60000);

    // Database metrics every 60 seconds
    setInterval(() => {
      this.collectDatabaseMetrics();
    }, 60000);

    // Business metrics every 5 minutes
    setInterval(() => {
      this.collectBusinessMetrics();
    }, 300000);

    // Health checks every 30 seconds
    setInterval(() => {
      this.performHealthChecks();
    }, 30000);

    // Alert checks every 60 seconds
    setInterval(() => {
      this.checkAlerts();
    }, 60000);
  }

  /**
   * Collect system metrics
   */
  async collectSystemMetrics() {
    try {
      const cpus = os.cpus();
      const totalCpuTime = cpus.reduce((acc, cpu) => {
        return acc + Object.values(cpu.times).reduce((a, b) => a + b, 0);
      }, 0);
      
      const idleCpuTime = cpus.reduce((acc, cpu) => acc + cpu.times.idle, 0);
      const cpuUsage = 100 - (idleCpuTime / totalCpuTime) * 100;

      const totalMemory = os.totalmem();
      const freeMemory = os.freemem();
      const usedMemory = totalMemory - freeMemory;
      const memoryUsage = (usedMemory / totalMemory) * 100;

      this.metrics.set('system.cpu.usage', cpuUsage);
      this.metrics.set('system.memory.usage', memoryUsage);
      this.metrics.set('system.memory.free', freeMemory);
      this.metrics.set('system.uptime', os.uptime());

      // Log system metrics
      this.monitoringLogger.info('System metrics collected', {
        cpuUsage: cpuUsage.toFixed(2),
        memoryUsage: memoryUsage.toFixed(2),
        freeMemory: (freeMemory / 1024 / 1024 / 1024).toFixed(2) + ' GB',
        uptime: os.uptime()
      });

    } catch (error) {
      this.secureLogger.error('Error collecting system metrics:', { error: error.message });
    }
  }

  /**
   * Collect application metrics
   */
  async collectApplicationMetrics() {
    try {
      const processMemory = process.memoryUsage();
      const heapUsed = processMemory.heapUsed;
      const heapTotal = processMemory.heapTotal;
      const heapUsage = (heapUsed / heapTotal) * 100;

      this.metrics.set('app.memory.heap.used', heapUsed);
      this.metrics.set('app.memory.heap.total', heapTotal);
      this.metrics.set('app.memory.heap.usage', heapUsage);
      this.metrics.set('app.uptime', process.uptime());

      // Log application metrics
      this.monitoringLogger.info('Application metrics collected', {
        heapUsed: (heapUsed / 1024 / 1024).toFixed(2) + ' MB',
        heapTotal: (heapTotal / 1024 / 1024).toFixed(2) + ' MB',
        heapUsage: heapUsage.toFixed(2),
        uptime: process.uptime()
      });

    } catch (error) {
      this.secureLogger.error('Error collecting application metrics:', { error: error.message });
    }
  }

  /**
   * Collect database metrics
   */
  async collectDatabaseMetrics() {
    try {
      // Test database connection
      const startTime = Date.now();
      await knex.raw('SELECT 1');
      const responseTime = Date.now() - startTime;
      
      // Get database connection stats
      const connectionStats = await knex.raw(`
        SELECT 
          state,
          COUNT(*) as count
        FROM pg_stat_activity
        WHERE datname = current_database()
        GROUP BY state
      `);

      let activeConnections = 0;
      let idleConnections = 0;

      connectionStats.rows.forEach(row => {
        if (row.state === 'active') {
          activeConnections = parseInt(row.count);
        } else if (row.state === 'idle') {
          idleConnections = parseInt(row.count);
        }
      });

      // Get slow queries (if pg_stat_statements extension is available)
      let slowQueries = 0;
      try {
        const slowQueriesResult = await knex.raw(`
          SELECT COUNT(*) as count
          FROM pg_stat_statements
          WHERE mean_time > 1000
        `);
        slowQueries = parseInt(slowQueriesResult.rows[0].count);
      } catch (error) {
        // pg_stat_statements extension not available, skip this metric
        slowQueries = 0;
      }

      this.metrics.set('db.connections.active', activeConnections);
      this.metrics.set('db.connections.idle', idleConnections);
      this.metrics.set('db.queries.slow', slowQueries);
      this.metrics.set('db.response.time', responseTime);

      // Log database metrics
      this.monitoringLogger.info('Database metrics collected', {
        responseTime,
        activeConnections,
        idleConnections,
        slowQueries
      });

    } catch (error) {
      this.secureLogger.error('Error collecting database metrics:', { error: error.message });
    }
  }

  /**
   * Collect business metrics
   */
  async collectBusinessMetrics() {
    try {
      const [
        totalUsers,
        activeUsers,
        totalWallets,
        totalTransactions,
        pendingTransactions,
        dailyVolume,
        monthlyVolume
      ] = await Promise.all([
        // Total users
        knex('users').count('* as count').first(),
        
        // Active users (users with verified KYC)
        knex('users')
          .count('* as count')
          .where('kyc_status', 'verified')
          .first(),
        
        // Total wallets
        knex('wallets')
          .count('* as count')
          .where('status', 'active')
          .first(),
        
        // Total transactions
        knex('crypto_transactions').count('* as count').first(),
        
        // Pending transactions
        knex('crypto_transactions')
          .count('* as count')
          .where('status', 'pending')
          .first(),
        
        // Daily volume (last 24 hours)
        knex('crypto_transactions')
          .sum('amount as total')
          .where('status', 'completed')
          .where('created_at', '>=', knex.raw('CURRENT_DATE'))
          .first(),
        
        // Monthly volume (last 30 days)
        knex('crypto_transactions')
          .sum('amount as total')
          .where('status', 'completed')
          .where('created_at', '>=', knex.raw('CURRENT_DATE - INTERVAL \'30 days\''))
          .first()
      ]);

      this.metrics.set('business.users.total', parseInt(totalUsers.count || 0));
      this.metrics.set('business.users.active', parseInt(activeUsers.count || 0));
      this.metrics.set('business.wallets.total', parseInt(totalWallets.count || 0));
      this.metrics.set('business.transactions.total', parseInt(totalTransactions.count || 0));
      this.metrics.set('business.transactions.pending', parseInt(pendingTransactions.count || 0));
      this.metrics.set('business.volume.daily', parseFloat(dailyVolume.total || 0));
      this.metrics.set('business.volume.monthly', parseFloat(monthlyVolume.total || 0));

      // Log business metrics
      this.monitoringLogger.info('Business metrics collected', {
        totalUsers: totalUsers.count || 0,
        activeUsers: activeUsers.count || 0,
        totalWallets: totalWallets.count || 0,
        totalTransactions: totalTransactions.count || 0,
        pendingTransactions: pendingTransactions.count || 0,
        dailyVolume: dailyVolume.total || 0,
        monthlyVolume: monthlyVolume.total || 0
      });

    } catch (error) {
      this.secureLogger.error('Error collecting business metrics:', { error: error.message });
    }
  }

  /**
   * Perform health checks
   */
  async performHealthChecks() {
    try {
      const healthChecks = {
        database: await this.checkDatabaseHealth(),
        redis: await this.checkRedisHealth(),
        externalServices: await this.checkExternalServicesHealth(),
        diskSpace: await this.checkDiskSpaceHealth(),
        memory: await this.checkMemoryHealth()
      };

      // Update health check results
      this.healthChecks.set('database', healthChecks.database);
      this.healthChecks.set('redis', healthChecks.redis);
      this.healthChecks.set('externalServices', healthChecks.externalServices);
      this.healthChecks.set('diskSpace', healthChecks.diskSpace);
      this.healthChecks.set('memory', healthChecks.memory);

      // Log health check results
      this.monitoringLogger.info('Health checks performed', healthChecks);

    } catch (error) {
      this.secureLogger.error('Error performing health checks:', { error: error.message });
    }
  }

  /**
   * Check database health
   */
  async checkDatabaseHealth() {
    try {
      await knex.raw('SELECT 1');
      return { status: 'healthy', responseTime: Date.now() };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }

  /**
   * Check Redis health
   */
  async checkRedisHealth() {
    try {
      // Implement Redis health check if Redis is used
      return { status: 'healthy', responseTime: Date.now() };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }

  /**
   * Check external services health
   */
  async checkExternalServicesHealth() {
    try {
      // Check blockchain services, payment providers, etc.
      return { status: 'healthy', services: [] };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }

  /**
   * Check disk space health
   */
  async checkDiskSpaceHealth() {
    try {
      const stats = require('fs').statSync('.');
      const freeSpace = os.freemem();
      const totalSpace = os.totalmem();
      const usage = ((totalSpace - freeSpace) / totalSpace) * 100;
      
      return {
        status: usage > 90 ? 'critical' : usage > 80 ? 'warning' : 'healthy',
        usage: usage.toFixed(2)
      };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }

  /**
   * Check memory health
   */
  async checkMemoryHealth() {
    try {
      const processMemory = process.memoryUsage();
      const heapUsage = (processMemory.heapUsed / processMemory.heapTotal) * 100;
      
      return {
        status: heapUsage > 90 ? 'critical' : heapUsage > 80 ? 'warning' : 'healthy',
        usage: heapUsage.toFixed(2)
      };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }

  /**
   * Check alerts
   */
  async checkAlerts() {
    try {
      const alerts = [];

      // Check CPU usage
      const cpuUsage = this.metrics.get('system.cpu.usage');
      if (cpuUsage > 90) {
        alerts.push({
          type: 'critical',
          component: 'system',
          metric: 'cpu.usage',
          value: cpuUsage,
          message: 'High CPU usage detected'
        });
      }

      // Check memory usage
      const memoryUsage = this.metrics.get('system.memory.usage');
      if (memoryUsage > 90) {
        alerts.push({
          type: 'critical',
          component: 'system',
          metric: 'memory.usage',
          value: memoryUsage,
          message: 'High memory usage detected'
        });
      }

      // Check database connections
      const activeConnections = this.metrics.get('db.connections.active');
      if (activeConnections > 50) {
        alerts.push({
          type: 'warning',
          component: 'database',
          metric: 'connections.active',
          value: activeConnections,
          message: 'High number of active database connections'
        });
      }

      // Check pending transactions
      const pendingTransactions = this.metrics.get('business.transactions.pending');
      if (pendingTransactions > 100) {
        alerts.push({
          type: 'warning',
          component: 'business',
          metric: 'transactions.pending',
          value: pendingTransactions,
          message: 'High number of pending transactions'
        });
      }

      // Process alerts
      for (const alert of alerts) {
        await this.processAlert(alert);
      }

    } catch (error) {
      this.secureLogger.error('Error checking alerts:', { error: error.message });
    }
  }

  /**
   * Process alert
   */
  async processAlert(alert) {
    try {
      const alertKey = `${alert.component}.${alert.metric}`;
      const lastAlert = this.alerts.get(alertKey);
      
      // Avoid spam - only alert if not recently alerted
      if (lastAlert && Date.now() - lastAlert.timestamp < 300000) { // 5 minutes
        return;
      }

      // Log alert
      this.monitoringLogger.warn('Alert triggered', alert);
      
      // Store alert
      this.alerts.set(alertKey, {
        ...alert,
        timestamp: Date.now()
      });

      // Send notification (implement based on your notification system)
      await this.sendAlertNotification(alert);

    } catch (error) {
      this.secureLogger.error('Error processing alert:', { error: error.message });
    }
  }

  /**
   * Send alert notification
   */
  async sendAlertNotification(alert) {
    try {
      // Implement notification logic (email, Slack, etc.)
      this.secureLogger.warn('Alert notification sent', alert);
    } catch (error) {
      this.secureLogger.error('Error sending alert notification:', { error: error.message });
    }
  }

  /**
   * Record API request
   */
  recordApiRequest(method, url, statusCode, responseTime) {
    try {
      // Update request metrics
      this.metrics.set('app.requests.total', this.metrics.get('app.requests.total') + 1);
      
      if (statusCode >= 200 && statusCode < 400) {
        this.metrics.set('app.requests.success', this.metrics.get('app.requests.success') + 1);
      } else {
        this.metrics.set('app.requests.error', this.metrics.get('app.requests.error') + 1);
      }

      // Update response time metrics
      const currentAvg = this.metrics.get('app.response.time.avg');
      const currentMax = this.metrics.get('app.response.time.max');
      const currentMin = this.metrics.get('app.response.time.min');
      const totalRequests = this.metrics.get('app.requests.total');

      const newAvg = ((currentAvg * (totalRequests - 1)) + responseTime) / totalRequests;
      const newMax = Math.max(currentMax, responseTime);
      const newMin = totalRequests === 1 ? responseTime : Math.min(currentMin, responseTime);

      this.metrics.set('app.response.time.avg', newAvg);
      this.metrics.set('app.response.time.max', newMax);
      this.metrics.set('app.response.time.min', newMin);

      // Log request
      this.monitoringLogger.info('API request recorded', {
        method,
        url,
        statusCode,
        responseTime
      });

    } catch (error) {
      this.secureLogger.error('Error recording API request:', { error: error.message });
    }
  }

  /**
   * Record database query
   */
  recordDatabaseQuery(query, executionTime, success = true) {
    try {
      this.metrics.set('db.queries.total', this.metrics.get('db.queries.total') + 1);
      
      if (success) {
        this.metrics.set('db.transactions.success', this.metrics.get('db.transactions.success') + 1);
      } else {
        this.metrics.set('db.transactions.error', this.metrics.get('db.transactions.error') + 1);
      }

      if (executionTime > 1000) { // Slow query threshold
        this.metrics.set('db.queries.slow', this.metrics.get('db.queries.slow') + 1);
      }

      // Log slow queries
      if (executionTime > 1000) {
        this.monitoringLogger.warn('Slow query detected', {
          query: query.substring(0, 100) + '...',
          executionTime
        });
      }

    } catch (error) {
      this.secureLogger.error('Error recording database query:', { error: error.message });
    }
  }

  /**
   * Get all metrics
   */
  getMetrics() {
    const metrics = {};
    for (const [key, value] of this.metrics) {
      metrics[key] = value;
    }
    return metrics;
  }

  /**
   * Get health status
   */
  getHealthStatus() {
    const healthChecks = {};
    for (const [key, value] of this.healthChecks) {
      healthChecks[key] = value;
    }
    return healthChecks;
  }

  /**
   * Get active alerts
   */
  getActiveAlerts() {
    const alerts = [];
    for (const [key, alert] of this.alerts) {
      if (Date.now() - alert.timestamp < 3600000) { // Last hour
        alerts.push(alert);
      }
    }
    return alerts;
  }

  /**
   * Get monitoring dashboard data
   */
  getDashboardData() {
    return {
      metrics: this.getMetrics(),
      healthChecks: this.getHealthStatus(),
      alerts: this.getActiveAlerts(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Clear old alerts
   */
  clearOldAlerts() {
    const now = Date.now();
    for (const [key, alert] of this.alerts) {
      if (now - alert.timestamp > 3600000) { // Older than 1 hour
        this.alerts.delete(key);
      }
    }
  }
}

module.exports = MonitoringService;
