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
