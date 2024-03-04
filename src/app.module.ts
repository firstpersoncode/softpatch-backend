import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import ORMConfig from './configs/orm.config';
import { AppController } from './app.controller';
import { AppMiddleware } from './app.middleware';
import { UserModule } from './modules/user/user.module';
import { AgencyModule } from './modules/agency/agency.module';
import { CustomerModule } from './modules/customer/customer.module';
import { DeveloperModule } from './modules/developer/developer.module';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [ORMConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) =>
        configService.get('typeorm'),
    }),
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
