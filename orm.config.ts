import { TypeOrmModuleOptions } from '@nestjs/typeorm';

const isProduction = ['prod', 'production'].includes(process.env.BUILD_ENV);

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
    max: isProduction ? 50 : 20, // More connections for production
    min: isProduction ? 10 : 5, // More min connections
    acquire: 30000, // Maximum time (ms) to try getting connection from pool
    idle: 10000, // Maximum time (ms) connection can be idle before being released
    evict: 1000, // How often to run eviction to remove idle connections
    connectionTimeoutMillis: isProduction ? 5000 : 1000, // Connection timeout
    idleTimeoutMillis: isProduction ? 60000 : 30000, // Idle timeout
    query_timeout: 60000, // Query timeout
    statement_timeout: 30000, // 30 seconds

    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
  },
  // Enable SSL for production
  ssl: isProduction ? { rejectUnauthorized: false } : false,
  // Connection retry configuration
  retryAttempts: isProduction ? 5 : 3,
  retryDelay: isProduction ? 1000 : 3000,
  // Enable query logging in development
  logging: !isProduction ? ['error', 'warn', 'log'] : ['error', 'warn'],
  // Connection pooling
  poolSize: isProduction ? 50 : 20,
};
