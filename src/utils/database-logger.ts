import { Logger as TypeOrmLogger } from 'typeorm';

interface QueryMetrics {
  query: string;
  parameters?: any[];
  startTime: number;
  startMemory: number;
}

export class DatabaseQueryLogger implements TypeOrmLogger {
  private readonly slowQueryThreshold = 1000; // 1 second
  private readonly heavyQueryThreshold = 2000; // 2 seconds
  private readonly memoryThreshold = 50 * 1024 * 1024; // 50 MB
  private activeQueries: Map<string, QueryMetrics> = new Map();

  /**
   * Logs query and parameters used in it.
   */
  logQuery(query: string, parameters?: any[]): void {
    const queryId = this.generateQueryId();
    const startMemory = process.memoryUsage().heapUsed;

    this.activeQueries.set(queryId, {
      query,
      parameters,
      startTime: Date.now(),
      startMemory,
    });

    // Log all queries in non-production environments for debugging
    if (!this.isProduction()) {
      console.log('\x1b[36m[DB Query]\x1b[0m', this.truncateQuery(query));
      if (parameters && parameters.length > 0) {
        console.log(
          '\x1b[36m[DB Params]\x1b[0m',
          JSON.stringify(parameters).substring(0, 200),
        );
      }
    }

    // Simulate query completion tracking (TypeORM doesn't have query end hooks)
    setTimeout(() => this.checkQueryCompletion(queryId), 100);
  }

  /**
   * Logs query that is slow.
   */
  logQuerySlow(time: number, query: string, parameters?: any[]): void {
    const memUsed = process.memoryUsage().heapUsed / 1024 / 1024;

    console.warn(
      `\x1b[33m[SLOW QUERY - ${time}ms]\x1b[0m`,
      this.truncateQuery(query),
    );
    console.warn(`\x1b[33m[Memory Usage]\x1b[0m ${memUsed.toFixed(2)} MB`);

    if (parameters && parameters.length > 0) {
      console.warn(
        `\x1b[33m[Parameters]\x1b[0m ${JSON.stringify(parameters).substring(0, 300)}`,
      );
    }

    // Log stack trace for very slow queries
    if (time > this.heavyQueryThreshold) {
      console.error(
        `\x1b[31m[CRITICAL SLOW QUERY - ${time}ms]\x1b[0m This query is severely impacting performance!`,
      );
      console.error(`\x1b[31m[Full Query]\x1b[0m`, query);
      if (this.shouldLogStackTrace()) {
        console.error('\x1b[31m[Stack Trace]\x1b[0m');
        console.trace();
      }
    }
  }

  /**
   * Logs query that failed.
   */
  logQueryError(
    error: string | Error,
    query: string,
    parameters?: any[],
  ): void {
    const memUsed = process.memoryUsage().heapUsed / 1024 / 1024;

    console.error('\x1b[31m[DB Query Error]\x1b[0m', error);
    console.error('\x1b[31m[Failed Query]\x1b[0m', this.truncateQuery(query));
    console.error(`\x1b[31m[Memory Usage]\x1b[0m ${memUsed.toFixed(2)} MB`);

    if (parameters && parameters.length > 0) {
      console.error(
        `\x1b[31m[Parameters]\x1b[0m ${JSON.stringify(parameters).substring(0, 300)}`,
      );
    }
  }

  /**
   * Logs schema build.
   */
  logSchemaBuild(message: string): void {
    console.log('\x1b[35m[DB Schema]\x1b[0m', message);
  }

  /**
   * Logs migration.
   */
  logMigration(message: string): void {
    console.log('\x1b[35m[DB Migration]\x1b[0m', message);
  }

  /**
   * Perform logging using given logger.
   */
  log(level: 'log' | 'info' | 'warn', message: any): void {
    switch (level) {
      case 'log':
      case 'info':
        console.log('\x1b[34m[DB Info]\x1b[0m', message);
        break;
      case 'warn':
        console.warn('\x1b[33m[DB Warning]\x1b[0m', message);
        break;
    }
  }

  /**
   * Check query completion and log memory metrics
   */
  private checkQueryCompletion(queryId: string): void {
    const metrics = this.activeQueries.get(queryId);
    if (!metrics) return;

    const duration = Date.now() - metrics.startTime;
    const currentMemory = process.memoryUsage().heapUsed;
    const memoryDelta = currentMemory - metrics.startMemory;
    const memoryDeltaMB = memoryDelta / 1024 / 1024;

    // Log if query took too long
    if (duration >= this.slowQueryThreshold) {
      this.logQuerySlow(duration, metrics.query, metrics.parameters);
    }

    // Log if query consumed significant memory
    if (Math.abs(memoryDelta) > this.memoryThreshold) {
      console.warn(
        `\x1b[33m[HIGH MEMORY QUERY]\x1b[0m Query consumed ${memoryDeltaMB.toFixed(2)} MB`,
      );
      console.warn(`\x1b[33m[Query]\x1b[0m`, this.truncateQuery(metrics.query));

      if (memoryDeltaMB > 100) {
        console.error(
          `\x1b[31m[CRITICAL MEMORY SPIKE]\x1b[0m Query consumed ${memoryDeltaMB.toFixed(2)} MB!`,
        );
        console.error(`\x1b[31m[Full Query]\x1b[0m`, metrics.query);
        if (this.shouldLogStackTrace()) {
          console.trace();
        }
      }
    }

    // Log detailed metrics in development
    if (!this.isProduction() && duration > 500) {
      console.log(
        `\x1b[36m[Query Metrics]\x1b[0m Duration: ${duration}ms, Memory: ${memoryDeltaMB.toFixed(2)} MB`,
      );
    }

    this.activeQueries.delete(queryId);
  }

  /**
   * Generate a unique query ID for tracking
   */
  private generateQueryId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  }

  /**
   * Truncate long queries for logging
   */
  private truncateQuery(query: string, maxLength: number = 200): string {
    const normalized = query.replace(/\s+/g, ' ').trim();
    return normalized.length > maxLength
      ? normalized.substring(0, maxLength) + '...'
      : normalized;
  }

  /**
   * Check if running in production
   */
  private isProduction(): boolean {
    return ['prod', 'production'].includes(process.env.BUILD_ENV);
  }

  /**
   * Determine if stack traces should be logged
   */
  private shouldLogStackTrace(): boolean {
    return process.env.DB_LOG_STACK_TRACE === 'true' || !this.isProduction();
  }

  /**
   * Get memory usage summary
   */
  public static logMemoryUsage(label?: string): void {
    const usage = process.memoryUsage();
    const prefix = label ? `[${label}]` : '[Memory Usage]';

    console.log(`\x1b[36m${prefix}\x1b[0m`, {
      heapUsed: `${(usage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
      heapTotal: `${(usage.heapTotal / 1024 / 1024).toFixed(2)} MB`,
      rss: `${(usage.rss / 1024 / 1024).toFixed(2)} MB`,
      external: `${(usage.external / 1024 / 1024).toFixed(2)} MB`,
    });
  }
}
