import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { FrameworkDto, FrameworksFiltersDto } from '../admin.dtos';
import { SessionGuard } from 'src/guards/session.guard';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { AdminCustomFrameworkService } from './admin-custom-framework.service';

@Controller('api/admin/custom-frameworks')
export class AdminCustomFrameworkController {
  constructor(
    private readonly adminCustomFrameworkService: AdminCustomFrameworkService,
  ) {}

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getCustomFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<FrameworkEntity[]> {
    return this.adminCustomFrameworkService.getFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countCustomFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<number> {
    return this.adminCustomFrameworkService.countFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('promotes')
  async promoteFrameworks(
    @Body()
    body: Array<
      FrameworkDto & {
        source_table: string;
        source_column: string;
        source_id: number;
      }
    >,
  ): Promise<MessageDto> {
    await this.adminCustomFrameworkService.promoteFrameworks(body);
    return { message: 'Frameworks promoted to main list successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('replaces')
  async replaceFrameworks(
    @Body()
    body: Array<
      FrameworkDto & {
        source_table: string;
        source_column: string;
        source_id: number;
        target_id: number;
      }
    >,
  ): Promise<MessageDto> {
    await this.adminCustomFrameworkService.replaceFrameworks(body);
    return { message: 'Frameworks promoted to main list successfully' };
  }
}
