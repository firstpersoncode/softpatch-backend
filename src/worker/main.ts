// eslint-disable-next-line @typescript-eslint/no-var-requires
import { config as dotenvConfig } from 'dotenv';
dotenvConfig({ path: '.env' });

import { DataSource } from 'typeorm';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { isProduction } from 'src/utils/helper';
import { sleep } from './libs/utils';
import { notificationConsumers } from './consumers/notification';
import { emailConsumers } from './consumers/email';

// Initialize TypeORM DataSource for worker
const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: isProduction()
    ? ['dist/**/*.entity{.ts,.js}']
    : ['src/**/*.entity{.ts,.js}'],
  synchronize: false,
  logging: false,
  ssl: isProduction() ? { rejectUnauthorized: false } : false,
});

async function setup() {
  // Initialize database connection first
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    console.log('✅ Database connection initialized');
  }

  const rabbit = new RabbitMQService();
  await rabbit.connect();
  const ch = await rabbit.getChannel();

  // prevent unhandled channel errors from crashing the process without logging
  if (ch.on) {
    ch.on('error', (err: any) => {
      console.error('RabbitMQ channel error', err);
    });
    ch.on('close', () => {
      console.warn('RabbitMQ channel closed');
    });
  }

  await notificationConsumers(rabbit, ch, AppDataSource);
  await emailConsumers(rabbit, ch);
  console.log('✅ Worker ready - all consumers attached');
}

// Global handlers to avoid the process terminating silently
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception in worker', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection in worker', reason);
});

// Reconnect loop: try to start the worker and if anything throws, wait and retry
async function run() {
  while (true) {
    try {
      await setup();
      // If setup returns (consumers attached), break out and keep running.
      // Consumers run on the channel; the process should stay alive while channel is open.
      return;
    } catch (err) {
      console.error('Worker setup failed, retrying in 5s', err);
      await sleep(5000);
    }
  }
}

run().catch((err) => {
  console.error('Fatal worker error', err);
});
