const knex = require('knex');
const knexfile = require('../knexfile');
const logger = require('../utils/logger');

/**
 * Database Optimization Service
 * Provides database performance monitoring and optimization
 */
class DatabaseOptimizationService {
  constructor() {
    this.db = knex(knexfile.development);
    this.performanceMetrics = {
      slowQueries: [],
      indexUsage: {},
      tableStats: {},
      connectionPool: {}
    };
    
    // Start monitoring
    this.startPerformanceMonitoring();
  }
  
  /**
   * Start performance monitoring
   */
  startPerformanceMonitoring() {
    // Monitor slow queries every 5 minutes
    setInterval(() => {
      this.identifySlowQueries();
    }, 5 * 60 * 1000);
    
    // Monitor index usage every 10 minutes
    setInterval(() => {
      this.analyzeIndexUsage();
    }, 10 * 60 * 1000);
    
    // Monitor table statistics every 15 minutes
    setInterval(() => {
      this.analyzeTableStatistics();
    }, 15 * 60 * 1000);
    
    // Monitor connection pool every minute
    setInterval(() => {
      this.monitorConnectionPool();
    }, 60 * 1000);
  }
  
  /**
   * Identify slow queries from PostgreSQL logs
   */
  async identifySlowQueries() {
    try {
      // Query to find slow queries (if pg_stat_statements is enabled)
      const slowQueries = await this.db.raw(`
        SELECT 
          query,
          calls,
          total_time,
          mean_time,
          rows,
          100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0) AS hit_percent
        FROM pg_stat_statements 
        WHERE mean_time > 1000  -- Queries taking more than 1 second on average
        ORDER BY mean_time DESC 
        LIMIT 10
      `);
      
      if (slowQueries.rows) {
        this.performanceMetrics.slowQueries = slowQueries.rows;
        
        // Log slow queries for investigation
        slowQueries.rows.forEach(query => {
          logger.warn('Slow query detected:', {
            query: query.query.substring(0, 100) + '...',
            meanTime: query.mean_time,
            calls: query.calls,
            hitPercent: query.hit_percent
          });
        });
      }
    } catch (error) {
      // pg_stat_statements might not be enabled
      logger.debug('pg_stat_statements not available for slow query monitoring');
    }
  }
  
  /**
   * Analyze index usage
   */
  async analyzeIndexUsage() {
    try {
      const indexUsage = await this.db.raw(`
        SELECT 
          schemaname,
          tablename,
          indexname,
          idx_tup_read,
          idx_tup_fetch,
          idx_scan,
          CASE 
            WHEN idx_scan = 0 THEN 'UNUSED'
            WHEN idx_scan < 100 THEN 'LOW_USAGE'
            ELSE 'ACTIVE'
          END as usage_status
        FROM pg_stat_user_indexes 
        ORDER BY idx_scan DESC
      `);
      
      if (indexUsage.rows) {
        this.performanceMetrics.indexUsage = indexUsage.rows;
        
        // Identify unused indexes
        const unusedIndexes = indexUsage.rows.filter(idx => idx.usage_status === 'UNUSED');
        if (unusedIndexes.length > 0) {
          logger.warn('Unused indexes detected:', unusedIndexes.map(idx => idx.indexname));
        }
      }
    } catch (error) {
      logger.error('Error analyzing index usage:', error);
    }
  }
  
  /**
   * Analyze table statistics
   */
  async analyzeTableStatistics() {
    try {
      const tableStats = await this.db.raw(`
        SELECT 
          schemaname,
          tablename,
          n_tup_ins as inserts,
          n_tup_upd as updates,
          n_tup_del as deletes,
          n_live_tup as live_tuples,
          n_dead_tup as dead_tuples,
          last_vacuum,
          last_autovacuum,
          last_analyze,
          last_autoanalyze
        FROM pg_stat_user_tables
        ORDER BY n_live_tup DESC
      `);
      
      if (tableStats.rows) {
        this.performanceMetrics.tableStats = tableStats.rows;
        
        // Identify tables that need vacuuming
        const tablesNeedingVacuum = tableStats.rows.filter(table => 
          table.dead_tuples > table.live_tuples * 0.1 // More than 10% dead tuples
        );
        
        if (tablesNeedingVacuum.length > 0) {
          logger.warn('Tables needing vacuum:', tablesNeedingVacuum.map(t => t.tablename));
        }
      }
    } catch (error) {
      logger.error('Error analyzing table statistics:', error);
    }
  }
  
  /**
   * Monitor connection pool
   */
  async monitorConnectionPool() {
    try {
      const connectionStats = await this.db.raw(`
        SELECT 
          state,
          COUNT(*) as count
        FROM pg_stat_activity 
        WHERE datname = current_database()
        GROUP BY state
      `);
      
      if (connectionStats.rows) {
        this.performanceMetrics.connectionPool = connectionStats.rows;
        
        // Check for too many active connections
        const activeConnections = connectionStats.rows.find(stat => stat.state === 'active');
        if (activeConnections && activeConnections.count > 50) {
          logger.warn('High number of active connections:', activeConnections.count);
        }
      }
    } catch (error) {
      logger.error('Error monitoring connection pool:', error);
    }
  }
  
  /**
   * Optimize specific queries
   */
  async optimizeQuery(query, params = []) {
    try {
      const startTime = Date.now();
      const result = await this.db.raw(query, params);
      const executionTime = Date.now() - startTime;
      
      if (executionTime > 1000) {
        logger.warn('Slow query execution:', {
          query: query.substring(0, 100) + '...',
          executionTime: executionTime + 'ms'
        });
      }
      
      return {
        result,
        executionTime,
        optimized: executionTime < 500 // Consider optimized if under 500ms
      };
    } catch (error) {
      logger.error('Query optimization error:', error);
      throw error;
    }
  }
  
  /**
   * Get performance metrics
   */
  getPerformanceMetrics() {
    return {
      ...this.performanceMetrics,
      timestamp: new Date(),
      recommendations: this.generateRecommendations()
    };
  }
  
  /**
   * Generate optimization recommendations
   */
  generateRecommendations() {
    const recommendations = [];
    
    // Analyze slow queries
    if (this.performanceMetrics.slowQueries.length > 0) {
      recommendations.push({
        type: 'slow_queries',
        priority: 'high',
        message: `${this.performanceMetrics.slowQueries.length} slow queries detected. Consider adding indexes or optimizing queries.`,
        action: 'Review and optimize slow queries'
      });
    }
    
    // Analyze unused indexes
    const unusedIndexes = this.performanceMetrics.indexUsage.filter(idx => idx.usage_status === 'UNUSED');
    if (unusedIndexes.length > 0) {
      recommendations.push({
        type: 'unused_indexes',
        priority: 'medium',
        message: `${unusedIndexes.length} unused indexes detected. Consider dropping them to improve write performance.`,
        action: 'Drop unused indexes'
      });
    }
    
    // Analyze table statistics
    const tablesNeedingVacuum = this.performanceMetrics.tableStats.filter(table => 
      table.dead_tuples > table.live_tuples * 0.1
    );
    if (tablesNeedingVacuum.length > 0) {
      recommendations.push({
        type: 'vacuum_needed',
        priority: 'medium',
        message: `${tablesNeedingVacuum.length} tables need vacuuming. Consider running VACUUM ANALYZE.`,
        action: 'Run VACUUM ANALYZE on affected tables'
      });
    }
    
    // Analyze connection pool
    const activeConnections = this.performanceMetrics.connectionPool.find(stat => stat.state === 'active');
    if (activeConnections && activeConnections.count > 50) {
      recommendations.push({
        type: 'connection_pool',
        priority: 'high',
        message: `High number of active connections (${activeConnections.count}). Consider connection pooling or query optimization.`,
        action: 'Optimize connection usage'
      });
    }
    
    return recommendations;
  }
  
  /**
   * Run maintenance tasks
   */
  async runMaintenance() {
    try {
      logger.info('Starting database maintenance...');
      
      // Analyze all tables
      await this.db.raw('ANALYZE');
      
      // Vacuum tables with high dead tuple ratio
      const tablesNeedingVacuum = this.performanceMetrics.tableStats.filter(table => 
        table.dead_tuples > table.live_tuples * 0.1
      );
      
      for (const table of tablesNeedingVacuum) {
        await this.db.raw(`VACUUM ANALYZE ${table.tablename}`);
        logger.info(`Vacuumed table: ${table.tablename}`);
      }
      
      // Update table statistics
      await this.analyzeTableStatistics();
      await this.analyzeIndexUsage();
      
      logger.info('Database maintenance completed');
      
    } catch (error) {
      logger.error('Database maintenance error:', error);
      throw error;
    }
  }
  
  /**
   * Create optimized indexes for common queries
   */
  async createOptimizedIndexes() {
    try {
      logger.info('Creating optimized indexes...');
      
      // Indexes for common wallet queries
      await this.db.raw(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_wallets_user_active 
        ON wallets (user_id) 
        WHERE status = 'active'
      `);
      
      // Indexes for transaction queries (without WHERE clause for compatibility)
      await this.db.raw(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_crypto_transactions_user_recent 
        ON crypto_transactions (user_id, created_at DESC)
      `);
      
      // Indexes for exchange rate queries
      await this.db.raw(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_exchange_rates_active_latest 
        ON exchange_rates (from_currency, to_currency, created_at DESC) 
        WHERE is_active = true
      `);
      
      logger.info('Optimized indexes created successfully');
      
    } catch (error) {
      logger.error('Error creating optimized indexes:', error);
      throw error;
    }
  }
  
  /**
   * Get query execution plan
   */
  async explainQuery(query, params = []) {
    try {
      const plan = await this.db.raw(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${query}`, params);
      return plan.rows[0]['QUERY PLAN'][0];
    } catch (error) {
      logger.error('Error explaining query:', error);
      throw error;
    }
  }
  
  /**
   * Close database connection
   */
  async close() {
    try {
      await this.db.destroy();
      logger.info('Database optimization service closed');
    } catch (error) {
      logger.error('Error closing database optimization service:', error);
    }
  }
}

module.exports = new DatabaseOptimizationService();