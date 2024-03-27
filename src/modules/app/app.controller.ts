import { Controller, Get } from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';

@Controller('api')
export class AppController {
  @Get()
  async getAppName(): Promise<MessageDto> {
    return { message: process.env.APP_NAME, statusCode: 200 };
  }
}
