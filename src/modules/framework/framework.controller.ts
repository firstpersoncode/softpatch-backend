import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { HeaderGuard } from 'src/guards/header.guard';

@Controller('api/framework')
export class FrameworkController {
  constructor(private readonly frameworkRepository: FrameworkRepository) {}

  @UseGuards(HeaderGuard)
  @Get()
  async getFrameworks(): Promise<FrameworkEntity[]> {
    return this.frameworkRepository.find();
  }
}
