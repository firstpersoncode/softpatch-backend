// eslint-disable-next-line @typescript-eslint/no-var-requires
require('dotenv').config();

import { NestExpressApplication } from '@nestjs/platform-express';
import { Request, Response, NextFunction } from 'express';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import * as bodyParser from 'body-parser';
import { AppModule } from './modules/app/app.module';
import { isProduction } from './utils/helper';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: isProduction()
      ? ['error', 'warn']
      : ['error', 'warn', 'log', 'debug'],
  });

  app.use(cookieParser());

  // Reduced body size limits for security (was 50mb, now 10mb)
  app.use(
    bodyParser.json({
      limit: '5mb',
      verify: (req: Request, res: Response, buf: Buffer) => {
        // Add request size monitoring
        if (buf.length > 5 * 1024 * 1024) {
          console.warn(
            `Large request body: ${buf.length} bytes from ${req.ip}`,
          );
        }
      },
    }),
  );
  app.use(
    bodyParser.urlencoded({
      limit: '5mb',
      extended: true,
      parameterLimit: 500, // Limit number of parameters
    }),
  );

  // Enhanced CORS configuration
  app.enableCors({
    origin: (origin, callback) => {
      const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, origin);
      } else {
        console.warn(`CORS blocked request from origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: [
      'Content-Type',
      'X-Header-Authentication',
      'X-Admin-Register-Key',
      'X-Zoho-Consumer-Key',
      'X-Token',
    ],
    credentials: true,
    maxAge: 86400, // Cache preflight requests for 24 hours
  });

  // Global request interceptor for basic monitoring
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - start;
      if (duration > 5000) {
        // Log slow requests (>5s)
        console.warn(
          `Slow request: ${req.method} ${req.path} took ${duration}ms`,
        );
      }
    });

    next();
  });

  // Trust proxy for accurate IP addresses behind ALB
  app.set('trust proxy', true);

  // Graceful shutdown with timeout
  const gracefulShutdown = (signal: string) => {
    console.log(`${signal} received, shutting down gracefully`);

    const shutdownTimeout = setTimeout(() => {
      console.error('Forced shutdown due to timeout');
      process.exit(1);
    }, 10000); // 10 second timeout

    app
      .close()
      .then(() => {
        console.log('Application closed successfully');
        clearTimeout(shutdownTimeout);
        process.exit(0);
      })
      .catch((error) => {
        console.error('Error during shutdown:', error);
        clearTimeout(shutdownTimeout);
        process.exit(1);
      });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Handle uncaught exceptions
  process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    gracefulShutdown('UNCAUGHT_EXCEPTION');
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    gracefulShutdown('UNHANDLED_REJECTION');
  });

  const port = process.env.APP_PORT || 8000;
  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Application failed to start:', error);
  process.exit(1);
});
