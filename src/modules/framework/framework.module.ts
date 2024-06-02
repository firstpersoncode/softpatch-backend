import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FrameworkController } from './framework.controller';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { FrameworkRepository } from 'src/repositories/framework.repository';

@Module({
  imports: [TypeOrmModule.forFeature([FrameworkEntity])],
  controllers: [FrameworkController],
  providers: [FrameworkRepository],
})
export class FrameworkModule {}
