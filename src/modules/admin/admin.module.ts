import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { AdminController } from './admin.controller';
import { SendgridService } from 'src/services/sendgrid.service';
import { AgencyEntity } from 'src/entities/agency.entity';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { AdminUsersService } from './admin-users.service';
import { AdminService } from './admin.service';
import { JWTService } from 'src/services/jwt.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([AdminEntity, AgencyEntity, DeveloperEntity]),
  ],
  controllers: [AdminController],
  providers: [
    AdminService,
    AdminAuthService,
    AdminRequestPasswordService,
    AdminUsersService,
    SendgridService,
    JWTService,
  ],
})
export class AdminModule {}
