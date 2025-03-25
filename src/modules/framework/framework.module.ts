import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FrameworkController } from './framework.controller';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FrameworkEntity])],
  controllers: [FrameworkController],
  providers: [FrameworkRepository],
})
export class FrameworkModule {}
