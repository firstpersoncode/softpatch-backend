import { Controller, Get } from '@nestjs/common';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';

@Controller('api/framework')
export class FrameworkController {
  constructor(private readonly frameworkRepository: FrameworkRepository) {}

  @Get()
  async getFrameworks(): Promise<FrameworkEntity[]> {
    return this.frameworkRepository.find();
  }
}
