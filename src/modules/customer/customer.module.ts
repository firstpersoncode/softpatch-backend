import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from '../user/user.service';
import { CustomerController } from './customer.controller';
import { UserEntity } from 'src/modules/user/user.entity';
import { CustomerEntity } from './customer.entity';
import { CustomerService } from './customer.service';

@Module({
  imports: [TypeOrmModule.forFeature([CustomerEntity, UserEntity])],
  controllers: [CustomerController],
  providers: [CustomerService, UserService],
})
export class CustomerModule {}
