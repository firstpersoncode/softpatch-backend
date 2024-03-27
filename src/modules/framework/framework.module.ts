import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FrameworkController } from './framework.controller';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { JWTService } from 'src/services/jwt.service';

@Module({
  imports: [TypeOrmModule.forFeature([FrameworkEntity])],
  controllers: [FrameworkController],
  providers: [JWTService],
})
export class FrameworkModule {}
