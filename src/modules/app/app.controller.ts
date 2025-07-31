import { Controller, Get } from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { version as packageVersion } from '../../../package.json';

@Controller('api')
export class AppController {
  @Get()
  async getAppName(): Promise<MessageDto & { version: string }> {
    const buildNumber = process.env.BUILD_NUMBER;
    const environment = process.env.APP_ENVIRONMENT || 'local';
    const envSuffix = environment === 'production' ? '' : `-${environment}`;

    const version = `${packageVersion}.${buildNumber || '0'}${envSuffix}`;

    return {
      message: process.env.APP_NAME,
      statusCode: 200,
      version: version,
    };
  }
}

@Controller()
export class HealthController {
  @Get('health')
  async getHealth(): Promise<{
    status: string;
    timestamp: string;
    uptime: number;
  }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }

  @Get('health/ready')
  async getReadiness(): Promise<{ status: string; timestamp: string }> {
    // Add database connectivity check here if needed
    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health/live')
  async getLiveness(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'alive',
      timestamp: new Date().toISOString(),
    };
  }
}
