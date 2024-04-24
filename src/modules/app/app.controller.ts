import { Controller, Get } from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
const packageVersion = process.env.npm_package_version;
const buildNumber = process.env.BUILD_NUMBER;
const environment = process.env.APP_ENVIRONMENT || 'local';
const envSuffix = environment === 'production' ? '' : `-${environment}`;

@Controller('api')
export class AppController {
  @Get()
  async getAppName(): Promise<MessageDto & { version: string }> {
    const version = `${packageVersion}.${buildNumber || '0'}${envSuffix}`;

    return {
      message: process.env.APP_NAME,
      statusCode: 200,
      version: version,
    };
  }
}
