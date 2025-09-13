const os = require('os');
const process = require('process');
const { performance } = require('perf_hooks');
const logger = require('../utils/logger');
const SecureLoggingService = require('./secureLoggingService');

/**
 * Performance Monitoring Service
 * Tracks and analyzes application performance metrics
 */
class PerformanceMonitoringService {
  constructor() {
    this.secureLogger = new SecureLoggingService();
    this.metrics = new Map();
    this.performanceData = [];
    this.maxDataPoints = 1000; // Keep last 1000 data points
    
    // Performance thresholds
    this.thresholds = {
      responseTime: {
        warning: 1000, // 1 second
        critical: 5000 // 5 seconds
      },
      memoryUsage: {
        warning: 80, // 80%
        critical: 90 // 90%
      },
      cpuUsage: {
        warning: 80, // 80%
        critical: 90 // 90%
      },
      databaseQueryTime: {
        warning: 1000, // 1 second
        critical: 5000 // 5 seconds
      }
    };
    
    // Initialize performance tracking
    this.initializePerformanceTracking();
  }

  /**
   * Initialize performance tracking
   */
  initializePerformanceTracking() {
    // Track system performance every 30 seconds
    setInterval(() => {
      this.collectSystemPerformance();
    }, 30000);
    
    // Clean up old performance data every 5 minutes
    setInterval(() => {
      this.cleanupPerformanceData();
    }, 300000);
  }

  /**
   * Start performance measurement
   */
  startMeasurement(name) {
    const startTime = performance.now();
    const startMemory = process.memoryUsage();
    
    return {
      name,
      startTime,
      startMemory,
      end: () => this.endMeasurement(name, startTime, startMemory)
    };
  }

  /**
   * End performance measurement
   */
  endMeasurement(name, startTime, startMemory) {
    const endTime = performance.now();
    const endMemory = process.memoryUsage();
    
    const measurement = {
      name,
      duration: endTime - startTime,
      memoryDelta: endMemory.heapUsed - startMemory.heapUsed,
      timestamp: new Date().toISOString()
    };
    
    this.recordPerformanceMetric(measurement);
    return measurement;
  }

  /**
   * Record performance metric
   */
  recordPerformanceMetric(metric) {
    try {
      // Add to performance data
      this.performanceData.push(metric);
      
      // Keep only recent data points
      if (this.performanceData.length > this.maxDataPoints) {
        this.performanceData = this.performanceData.slice(-this.maxDataPoints);
      }
      
      // Update aggregated metrics
      this.updateAggregatedMetrics(metric);
      
      // Check for performance issues
      this.checkPerformanceThresholds(metric);
      
    } catch (error) {
      this.secureLogger.error('Error recording performance metric:', { error: error.message });
    }
  }

  /**
   * Update aggregated metrics
   */
  updateAggregatedMetrics(metric) {
    const key = `performance.${metric.name}`;
    
    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        count: 0,
        totalDuration: 0,
        avgDuration: 0,
        maxDuration: 0,
        minDuration: Infinity,
        totalMemoryDelta: 0,
        avgMemoryDelta: 0
      });
    }
    
    const stats = this.metrics.get(key);
    stats.count++;
    stats.totalDuration += metric.duration;
    stats.avgDuration = stats.totalDuration / stats.count;
    stats.maxDuration = Math.max(stats.maxDuration, metric.duration);
    stats.minDuration = Math.min(stats.minDuration, metric.duration);
    stats.totalMemoryDelta += metric.memoryDelta;
    stats.avgMemoryDelta = stats.totalMemoryDelta / stats.count;
    
    this.metrics.set(key, stats);
  }

  /**
   * Check performance thresholds
   */
  checkPerformanceThresholds(metric) {
    const thresholds = this.thresholds;
    
    // Check response time thresholds
    if (metric.duration > thresholds.responseTime.critical) {
      this.secureLogger.warn('Critical performance issue detected', {
        metric: metric.name,
        duration: metric.duration,
        threshold: thresholds.responseTime.critical,
        type: 'response_time_critical'
      });
    } else if (metric.duration > thresholds.responseTime.warning) {
      this.secureLogger.warn('Performance warning detected', {
        metric: metric.name,
        duration: metric.duration,
        threshold: thresholds.responseTime.warning,
        type: 'response_time_warning'
      });
    }
    
    // Check memory usage thresholds
    const memoryUsagePercent = (metric.memoryDelta / (1024 * 1024)) * 100; // Convert to MB
    if (memoryUsagePercent > thresholds.memoryUsage.critical) {
      this.secureLogger.warn('Critical memory usage detected', {
        metric: metric.name,
        memoryDelta: memoryUsagePercent,
        threshold: thresholds.memoryUsage.critical,
        type: 'memory_usage_critical'
      });
    } else if (memoryUsagePercent > thresholds.memoryUsage.warning) {
      this.secureLogger.warn('Memory usage warning detected', {
        metric: metric.name,
        memoryDelta: memoryUsagePercent,
        threshold: thresholds.memoryUsage.warning,
        type: 'memory_usage_warning'
      });
    }
  }

  /**
   * Collect system performance metrics
   */
  collectSystemPerformance() {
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
      
      const processMemory = process.memoryUsage();
      const heapUsage = (processMemory.heapUsed / processMemory.heapTotal) * 100;
      
      const systemMetrics = {
        timestamp: new Date().toISOString(),
        cpu: {
          usage: cpuUsage,
          loadAverage: os.loadavg()
        },
        memory: {
          system: {
            total: totalMemory,
            used: usedMemory,
            free: freeMemory,
            usage: memoryUsage
          },
          process: {
            heapUsed: processMemory.heapUsed,
            heapTotal: processMemory.heapTotal,
            heapUsage: heapUsage,
            external: processMemory.external,
            rss: processMemory.rss
          }
        },
        uptime: {
          system: os.uptime(),
          process: process.uptime()
        }
      };
      
      // Check system performance thresholds
      if (cpuUsage > this.thresholds.cpuUsage.critical) {
        this.secureLogger.warn('Critical CPU usage detected', {
          cpuUsage,
          threshold: this.thresholds.cpuUsage.critical,
          type: 'cpu_usage_critical'
        });
      } else if (cpuUsage > this.thresholds.cpuUsage.warning) {
        this.secureLogger.warn('CPU usage warning detected', {
          cpuUsage,
          threshold: this.thresholds.cpuUsage.warning,
          type: 'cpu_usage_warning'
        });
      }
      
      if (memoryUsage > this.thresholds.memoryUsage.critical) {
        this.secureLogger.warn('Critical system memory usage detected', {
          memoryUsage,
          threshold: this.thresholds.memoryUsage.critical,
          type: 'system_memory_critical'
        });
      } else if (memoryUsage > this.thresholds.memoryUsage.warning) {
        this.secureLogger.warn('System memory usage warning detected', {
          memoryUsage,
          threshold: this.thresholds.memoryUsage.warning,
          type: 'system_memory_warning'
        });
      }
      
      // Store system metrics
      this.metrics.set('system.cpu.usage', cpuUsage);
      this.metrics.set('system.memory.usage', memoryUsage);
      this.metrics.set('system.memory.free', freeMemory);
      this.metrics.set('process.memory.heap.usage', heapUsage);
      this.metrics.set('process.uptime', process.uptime());
      
      return systemMetrics;
      
    } catch (error) {
      this.secureLogger.error('Error collecting system performance:', { error: error.message });
      return null;
    }
  }

  /**
   * Track API request performance
   */
  trackApiRequest(req, res, next) {
    const startTime = performance.now();
    const startMemory = process.memoryUsage();
    
    res.on('finish', () => {
      const endTime = performance.now();
      const endMemory = process.memoryUsage();
      
      const metric = {
        name: 'api_request',
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        duration: endTime - startTime,
        memoryDelta: endMemory.heapUsed - startMemory.heapUsed,
        timestamp: new Date().toISOString()
      };
      
      this.recordPerformanceMetric(metric);
    });
    
    next();
  }

  /**
   * Track database query performance
   */
  trackDatabaseQuery(query, executionTime, success = true) {
    const metric = {
      name: 'database_query',
      query: query.substring(0, 100) + '...', // Truncate query
      executionTime,
      success,
      timestamp: new Date().toISOString()
    };
    
    this.recordPerformanceMetric(metric);
    
    // Check database performance thresholds
    if (executionTime > this.thresholds.databaseQueryTime.critical) {
      this.secureLogger.warn('Critical database query performance detected', {
        query: metric.query,
        executionTime,
        threshold: this.thresholds.databaseQueryTime.critical,
        type: 'database_query_critical'
      });
    } else if (executionTime > this.thresholds.databaseQueryTime.warning) {
      this.secureLogger.warn('Database query performance warning detected', {
        query: metric.query,
        executionTime,
        threshold: this.thresholds.databaseQueryTime.warning,
        type: 'database_query_warning'
      });
    }
  }

  /**
   * Track external service call performance
   */
  trackExternalServiceCall(service, operation, duration, success = true) {
    const metric = {
      name: 'external_service_call',
      service,
      operation,
      duration,
      success,
      timestamp: new Date().toISOString()
    };
    
    this.recordPerformanceMetric(metric);
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats() {
    const stats = {};
    
    // Convert metrics map to object
    for (const [key, value] of this.metrics) {
      stats[key] = value;
    }
    
    // Add recent performance data summary
    const recentData = this.performanceData.slice(-100); // Last 100 measurements
    stats.recentPerformance = {
      count: recentData.length,
      avgDuration: recentData.reduce((sum, m) => sum + m.duration, 0) / recentData.length,
      maxDuration: Math.max(...recentData.map(m => m.duration)),
      minDuration: Math.min(...recentData.map(m => m.duration))
    };
    
    return stats;
  }

  /**
   * Get performance trends
   */
  getPerformanceTrends(timeWindow = 3600000) { // 1 hour default
    const now = Date.now();
    const cutoff = now - timeWindow;
    
    const recentData = this.performanceData.filter(data => {
      return new Date(data.timestamp).getTime() > cutoff;
    });
    
    // Group by metric name
    const trends = {};
    
    for (const data of recentData) {
      if (!trends[data.name]) {
        trends[data.name] = [];
      }
      trends[data.name].push(data);
    }
    
    // Calculate trends for each metric
    const trendAnalysis = {};
    
    for (const [metricName, data] of Object.entries(trends)) {
      if (data.length > 1) {
        const durations = data.map(d => d.duration);
        const avgDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
        
        // Simple trend calculation (comparing first half vs second half)
        const midPoint = Math.floor(data.length / 2);
        const firstHalf = durations.slice(0, midPoint);
        const secondHalf = durations.slice(midPoint);
        
        const firstHalfAvg = firstHalf.reduce((sum, d) => sum + d, 0) / firstHalf.length;
        const secondHalfAvg = secondHalf.reduce((sum, d) => sum + d, 0) / secondHalf.length;
        
        const trend = secondHalfAvg > firstHalfAvg ? 'increasing' : 'decreasing';
        const trendPercent = Math.abs((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100;
        
        trendAnalysis[metricName] = {
          count: data.length,
          avgDuration,
          trend,
          trendPercent: trendPercent.toFixed(2),
          firstHalfAvg,
          secondHalfAvg
        };
      }
    }
    
    return trendAnalysis;
  }

  /**
   * Get slowest operations
   */
  getSlowestOperations(limit = 10) {
    const sortedData = this.performanceData
      .sort((a, b) => b.duration - a.duration)
      .slice(0, limit);
    
    return sortedData.map(data => ({
      name: data.name,
      duration: data.duration,
      timestamp: data.timestamp,
      memoryDelta: data.memoryDelta
    }));
  }

  /**
   * Get performance alerts
   */
  getPerformanceAlerts() {
    const alerts = [];
    const now = Date.now();
    const recentWindow = 300000; // 5 minutes
    
    // Check for recent performance issues
    const recentData = this.performanceData.filter(data => {
      return now - new Date(data.timestamp).getTime() < recentWindow;
    });
    
    // Group by metric name and check for patterns
    const metricGroups = {};
    for (const data of recentData) {
      if (!metricGroups[data.name]) {
        metricGroups[data.name] = [];
      }
      metricGroups[data.name].push(data);
    }
    
    for (const [metricName, data] of Object.entries(metricGroups)) {
      if (data.length >= 3) { // At least 3 recent measurements
        const avgDuration = data.reduce((sum, d) => sum + d.duration, 0) / data.length;
        const maxDuration = Math.max(...data.map(d => d.duration));
        
        if (avgDuration > this.thresholds.responseTime.warning) {
          alerts.push({
            type: 'performance_warning',
            metric: metricName,
            message: `Average response time for ${metricName} is ${avgDuration.toFixed(2)}ms`,
            severity: 'warning',
            avgDuration,
            maxDuration,
            count: data.length
          });
        }
        
        if (maxDuration > this.thresholds.responseTime.critical) {
          alerts.push({
            type: 'performance_critical',
            metric: metricName,
            message: `Maximum response time for ${metricName} is ${maxDuration.toFixed(2)}ms`,
            severity: 'critical',
            avgDuration,
            maxDuration,
            count: data.length
          });
        }
      }
    }
    
    return alerts;
  }

  /**
   * Clean up old performance data
   */
  cleanupPerformanceData() {
    const now = Date.now();
    const cutoff = now - (24 * 60 * 60 * 1000); // 24 hours
    
    this.performanceData = this.performanceData.filter(data => {
      return new Date(data.timestamp).getTime() > cutoff;
    });
    
    this.secureLogger.debug('Performance data cleanup completed', {
      remainingDataPoints: this.performanceData.length
    });
  }

  /**
   * Set performance thresholds
   */
  setThresholds(newThresholds) {
    this.thresholds = { ...this.thresholds, ...newThresholds };
    this.secureLogger.info('Performance thresholds updated', { thresholds: this.thresholds });
  }

  /**
   * Get performance dashboard data
   */
  getDashboardData() {
    return {
      stats: this.getPerformanceStats(),
      trends: this.getPerformanceTrends(),
      slowestOperations: this.getSlowestOperations(),
      alerts: this.getPerformanceAlerts(),
      thresholds: this.thresholds,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = PerformanceMonitoringService;
