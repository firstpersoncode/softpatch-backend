import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from 'src/decorators/roles.decorator';
import { ProfileDto } from './customer.dtos';
import { CustomerEntity } from './customer.entity';
import { CustomerService } from './customer.service';
import { ProtectedGuard } from 'src/guards/protected.guard';
import { RolesGuard } from 'src/guards/roles.guard';

@Controller('api/customer')
@Roles(['customer'])
@UseGuards(ProtectedGuard, RolesGuard)
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('profile')
  async me(@Req() req: Request): Promise<CustomerEntity> {
    return this.customerService.getProfile(req);
  }

  @Post('profile')
  async storeProfile(
    @Req() req: Request,
    @Body() body: ProfileDto,
  ): Promise<CustomerEntity> {
    return this.customerService.storeProfile(req, body);
  }
}
