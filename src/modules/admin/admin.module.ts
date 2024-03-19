import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { SendgridService } from 'src/services/sendgrid.service';
import { AgencyEntity } from 'src/entities/agency.entity';
import { DeveloperEntity } from 'src/entities/developer.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AdminEntity, AgencyEntity, DeveloperEntity]),
  ],
  controllers: [AdminController],
  providers: [AdminService, SendgridService],
})
export class AdminModule {}
