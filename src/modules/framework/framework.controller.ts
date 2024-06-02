import { Controller, Get, UseGuards } from '@nestjs/common';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { HeaderGuard } from 'src/guards/header.guard';
import { FrameworkRepository } from 'src/repositories/framework.repository';

@Controller('api/framework')
export class FrameworkController {
  constructor(private readonly frameworkRepository: FrameworkRepository) {}

  @UseGuards(HeaderGuard)
  @Get()
  async getFrameworks(): Promise<FrameworkEntity[]> {
    return this.frameworkRepository.find();
  }
}
