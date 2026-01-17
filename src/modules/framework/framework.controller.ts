import { Controller, Get } from '@nestjs/common';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { FrameworkService } from './framework.service';

@Controller('api/framework')
export class FrameworkController {
  constructor(private readonly frameworkService: FrameworkService) {}

  @Get()
  async getFrameworks(): Promise<FrameworkEntity[]> {
    return this.frameworkService.getFrameworks();
  }
}
