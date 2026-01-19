import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FrameworkController } from './framework.controller';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';
import { FrameworkService } from './framework.service';
import { CacheModule } from 'src/services/cache.module';

@Module({
  imports: [TypeOrmModule.forFeature([FrameworkEntity]), CacheModule],
  controllers: [FrameworkController],
  providers: [FrameworkRepository, FrameworkService],
  exports: [FrameworkService], // Export service so other modules can use it
})
export class FrameworkModule {}
