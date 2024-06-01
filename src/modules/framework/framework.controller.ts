import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { HeaderGuard } from 'src/guards/header.guard';
import { Repository } from 'typeorm';

@Controller('api/framework')
export class FrameworkController {
  constructor(
    @InjectRepository(FrameworkEntity)
    private readonly frameworkRepository: Repository<FrameworkEntity>,
  ) {}

  @UseGuards(HeaderGuard)
  @Get()
  async getFrameworks(): Promise<FrameworkEntity[]> {
    return this.frameworkRepository.find();
  }
}
