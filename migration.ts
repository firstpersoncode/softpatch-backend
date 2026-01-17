import { DataSource } from 'typeorm';
import { config as dotenvConfig } from 'dotenv';
import { isProduction } from './src/utils/helper';

dotenvConfig({ path: '.env' });

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: ['dist/**/*.entity{.ts,.js}'],
  migrations: ['dist/**/migrations/**/*{.ts,.js}'],
  // ssl: isProduction() ? { rejectUnauthorized: false } : false,
  ssl: { rejectUnauthorized: false },
});
