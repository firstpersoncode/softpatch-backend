// eslint-disable-next-line @typescript-eslint/no-var-requires
require('dotenv').config();

import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());
  app.enableCors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        'https://softpatch-frontend-developer.shadowghosts.xyz',
        'https://d33469yz2otoij.cloudfront.net',
        'http://softpatch-frontend-developer.shadowghosts.xyz.s3-website-ap-southeast-1.amazonaws.com',
      ];

      if (!['prod', 'production'].includes(process.env.NODE_ENV))
        allowedOrigins.push('http://localhost:3000', 'http://localhost:3001');

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, origin);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: ['content-type'],
    credentials: true,
  });

  await app.listen(process.env.APP_PORT || 8000);
}
bootstrap();
