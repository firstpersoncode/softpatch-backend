import { Controller, Get, UseGuards } from '@nestjs/common';
import { MessageDto } from './dtos/response.dtos';
import { FrameworkEntity } from './entities/framework.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProtectedGuard } from './guards/protected.guard';

@Controller('api')
export class AppController {
  constructor(
    @InjectRepository(FrameworkEntity)
    private readonly frameworkRepository: Repository<FrameworkEntity>,
  ) {}

  @Get()
  async getAppName(): Promise<MessageDto> {
    return { message: process.env.APP_NAME, statusCode: 200 };
  }

  @UseGuards(ProtectedGuard)
  @Get('frameworks')
  async getFrameworks(): Promise<FrameworkEntity[]> {
    return this.frameworkRepository.find();
  }
}
