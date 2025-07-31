import { TypeOrmModuleOptions } from '@nestjs/typeorm';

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
    max: 20, // Maximum number of connections in pool
    min: 5, // Minimum number of connections in pool
    acquire: 30000, // Maximum time (ms) to try getting connection from pool
    idle: 10000, // Maximum time (ms) connection can be idle before being released
    evict: 1000, // How often to run eviction to remove idle connections
    connectionTimeoutMillis: 2000, // Connection timeout
    idleTimeoutMillis: 30000, // Idle timeout
    query_timeout: 60000, // Query timeout
  },
  // Enable SSL for production
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
  // Connection retry configuration
  retryAttempts: 3,
  retryDelay: 3000,
  // Enable query logging in development
  logging:
    process.env.NODE_ENV === 'development' ? ['query', 'error'] : ['error'],
  // Connection pooling
  poolSize: 20,
};
