import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { isProduction, isNotDev } from './src/utils/helper';
import { DatabaseQueryLogger } from './src/utils/database-logger';

export const ORMConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: ['dist/**/*.entity{.ts,.js}'],
  migrations: ['dist/**/migrations/*{.ts,.js}'],
  synchronize: false,
  migrationsRun: true,
  // Connection pooling configuration
  extra: {
    max: isProduction() ? 25 : 15, // Reduced from 50 to 25
    min: isProduction() ? 5 : 3, // Reduced from 10 to 5
    acquire: 30000,
    idle: 10000,
    evict: 1000,
    connectionTimeoutMillis: isProduction() ? 5000 : 1000,
    idleTimeoutMillis: isProduction() ? 30000 : 15000, // Reduced from 60s to 30s
    query_timeout: 60000 * 5,
    statement_timeout: 60000 * 5,

    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
  },
  // Enable SSL for production
  ssl: isNotDev() ? { rejectUnauthorized: false } : false,
  // Connection retry configuration
  retryAttempts: isProduction() ? 5 : 3,
  retryDelay: isProduction() ? 1000 : 3000,
  // Enable query logging with custom logger
  logging: !isProduction()
    ? ['error', 'warn', 'log', 'query']
    : ['error', 'warn', 'query'],
  logger: new DatabaseQueryLogger(),
  // Track slow queries (in milliseconds)
  maxQueryExecutionTime: isProduction() ? 2000 : 1000, // Log queries taking longer than 1s (dev) or 2s (prod)
  // Connection pooling
  poolSize: isProduction() ? 25 : 15,
};
