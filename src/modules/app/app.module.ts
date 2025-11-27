import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ORMConfig } from '../../../orm.config';
import { AppController, HealthController } from './app.controller';
import { AdminModule } from '../admin/admin.module';
import { AgencyModule } from '../agency/agency.module';
import { DeveloperModule } from '../developer/developer.module';
import { FrameworkModule } from '../framework/framework.module';
import { ClientModule } from '../client/client.module';
import { SchedulerModule } from '../scheduler/scheduler.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import { SessionModule } from '../session/session.module';
import { TalentModule } from '../talent/talent.module';
import { UserModule } from '../user/user.module';
import { RecruiterModule } from '../recruiter/recruiter.module';
import { OpeningModule } from '../opening/opening.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(ORMConfig),
    UserModule,
    SessionModule,
    OpeningModule,
    TalentModule,
    RecruiterModule,
    ClientModule,
    AdminModule,
    AgencyModule,
    DeveloperModule,
    FrameworkModule,
    SchedulerModule,
    // Rate limiting configuration
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute window
        limit: ['prod', 'production'].includes(process.env.BUILD_ENV)
          ? 1000
          : 10000, // 1000 requests per minute in production, 10000 in staging
      },
      {
        ttl: 3600000, // 1 hour window
        limit: ['prod', 'production'].includes(process.env.BUILD_ENV)
          ? 10000
          : 100000, // 10000 requests per hour in production, 100000 in staging
      },
    ]),
  ],
  controllers: [AppController, HealthController],
  providers: [
    // Global rate limiting guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
