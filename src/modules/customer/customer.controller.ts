import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { ProfileDto } from './customer.dtos';
import { CustomerEntity } from './customer.entity';
import { CustomerService } from './customer.service';

@Controller('api/customer')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('profile')
  @Roles(['customer'])
  async me(@Req() req: Request): Promise<CustomerEntity> {
    return this.customerService.getProfile(req);
  }

  @Post('profile')
  @Roles(['customer'])
  async storeProfile(
    @Req() req: Request,
    @Body() body: ProfileDto,
  ): Promise<CustomerEntity> {
    return this.customerService.storeProfile(req, body);
  }
}
