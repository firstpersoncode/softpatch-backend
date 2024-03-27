import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { Repository } from 'typeorm';

@Controller('api/framework')
export class FrameworkController {
  constructor(
    @InjectRepository(FrameworkEntity)
    private readonly frameworkRepository: Repository<FrameworkEntity>,
  ) {}

  @UseGuards(ProtectedGuard)
  @Get()
  async getFrameworks(): Promise<FrameworkEntity[]> {
    return this.frameworkRepository.find();
  }
}
