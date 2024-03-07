import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ORMConfig } from '../orm.config';
import { AppController } from './app.controller';
import { AppMiddleware } from './app.middleware';
import { UserModule } from './modules/user/user.module';
import { AgencyModule } from './modules/agency/agency.module';
import { CustomerModule } from './modules/customer/customer.module';
import { DeveloperModule } from './modules/developer/developer.module';
import { UserEntity } from './modules/user/user.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot(ORMConfig),
    TypeOrmModule.forFeature([UserEntity]),
    UserModule,
    AgencyModule,
    CustomerModule,
    DeveloperModule,
  ],
  controllers: [AppController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AppMiddleware).forRoutes('*');
  }
}
