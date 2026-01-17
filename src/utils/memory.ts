import { isProduction } from './helper';

export interface MemorySnapshot {
  heapUsed: number;
  heapTotal: number;
  rss: number;
  external: number;
  timestamp: number;
}

export interface MemoryDiff {
  heapUsedDelta: number;
  heapTotalDelta: number;
  rssDelta: number;
  externalDelta: number;
  duration: number;
}

/**
 * Capture current memory usage
 */
export function captureMemorySnapshot(): MemorySnapshot {
  const usage = process.memoryUsage();
  return {
    heapUsed: usage.heapUsed,
    heapTotal: usage.heapTotal,
    rss: usage.rss,
    external: usage.external,
    timestamp: Date.now(),
  };
}

/**
 * Calculate difference between two memory snapshots
 */
export function calculateMemoryDiff(
  before: MemorySnapshot,
  after: MemorySnapshot,
): MemoryDiff {
  return {
    heapUsedDelta: after.heapUsed - before.heapUsed,
    heapTotalDelta: after.heapTotal - before.heapTotal,
    rssDelta: after.rss - before.rss,
    externalDelta: after.external - before.external,
    duration: after.timestamp - before.timestamp,
  };
}

/**
 * Format bytes to human-readable format
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)} ${sizes[i]}`;
}

/**
 * Log memory usage with optional label
 */
export function logMemoryUsage(label: string = 'Memory Usage'): void {
  const usage = process.memoryUsage();
  console.log(`\x1b[36m[${label}]\x1b[0m`, {
    heapUsed: `${(usage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
    heapTotal: `${(usage.heapTotal / 1024 / 1024).toFixed(2)} MB`,
    rss: `${(usage.rss / 1024 / 1024).toFixed(2)} MB`,
    external: `${(usage.external / 1024 / 1024).toFixed(2)} MB`,
  });
}

/**
 * Track memory usage for an async operation
 * Useful for wrapping database queries or heavy operations
 */
export async function trackMemory<T>(
  operation: () => Promise<T>,
  operationName: string,
  warnThresholdMB: number = 50,
): Promise<T> {
  const before = captureMemorySnapshot();
  const startTime = Date.now();

  try {
    const result = await operation();
    const after = captureMemorySnapshot();
    const diff = calculateMemoryDiff(before, after);
    const duration = Date.now() - startTime;

    const heapUsedMB = diff.heapUsedDelta / 1024 / 1024;

    // Log if operation consumed significant memory or took long
    if (Math.abs(heapUsedMB) > warnThresholdMB || duration > 1000) {
      const level =
        Math.abs(heapUsedMB) > warnThresholdMB * 2 ? 'error' : 'warn';
      const color = level === 'error' ? '\x1b[31m' : '\x1b[33m';

      console[level](`${color}[Memory Tracking - ${operationName}]\x1b[0m`, {
        duration: `${duration}ms`,
        heapUsed: formatBytes(diff.heapUsedDelta),
        heapTotal: formatBytes(diff.heapTotalDelta),
        rss: formatBytes(diff.rssDelta),
      });

      if (Math.abs(heapUsedMB) > warnThresholdMB * 2) {
        console.error(
          `${color}[CRITICAL]\x1b[0m Operation "${operationName}" consumed ${Math.abs(heapUsedMB).toFixed(2)} MB`,
        );
      }
    } else if (!isProduction() && duration > 500) {
      // Log in development for operations taking >500ms
      console.log(`\x1b[36m[Memory Tracking - ${operationName}]\x1b[0m`, {
        duration: `${duration}ms`,
        heapUsed: formatBytes(diff.heapUsedDelta),
      });
    }

    return result;
  } catch (error) {
    const after = captureMemorySnapshot();
    const diff = calculateMemoryDiff(before, after);
    const duration = Date.now() - startTime;

    console.error(
      `\x1b[31m[Memory Tracking Failed - ${operationName}]\x1b[0m`,
      {
        duration: `${duration}ms`,
        heapUsed: formatBytes(diff.heapUsedDelta),
        error: error.message,
      },
    );

    throw error;
  }
}

/**
 * Decorator to track memory usage for class methods
 * Usage: @TrackMemory('MethodName')
 */
export function TrackMemory(
  operationName?: string,
  warnThresholdMB: number = 50,
) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;
    const name = operationName || `${target.constructor.name}.${propertyKey}`;

    descriptor.value = async function (...args: any[]) {
      return trackMemory(
        () => originalMethod.apply(this, args),
        name,
        warnThresholdMB,
      );
    };

    return descriptor;
  };
}
