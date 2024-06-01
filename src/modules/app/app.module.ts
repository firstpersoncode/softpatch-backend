import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ORMConfig } from '../../../orm.config';
import { AppController } from './app.controller';
import { AdminModule } from '../admin/admin.module';
import { AgencyModule } from '../agency/agency.module';
import { DeveloperModule } from '../developer/developer.module';
import { FrameworkModule } from '../framework/framework.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(ORMConfig),
    AdminModule,
    AgencyModule,
    DeveloperModule,
    FrameworkModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
