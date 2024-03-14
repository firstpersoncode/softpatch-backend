import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ORMConfig } from '../orm.config';
import { AppController } from './app.controller';
import { AppMiddleware } from './app.middleware';

import { AgencyModule } from './modules/agency/agency.module';
import { DeveloperModule } from './modules/developer/developer.module';
import { FrameworkEntity } from './entities/framework.entity';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(ORMConfig),
    TypeOrmModule.forFeature([FrameworkEntity]),
    AdminModule,
    AgencyModule,
    DeveloperModule,
  ],
  controllers: [AppController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AppMiddleware).forRoutes('*');
  }
}
