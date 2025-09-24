import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { FrameworkDto, FrameworksFiltersDto } from '../admin.dtos';
import { SessionGuard } from 'src/guards/session.guard';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { AdminFrameworkService } from './admin-framework.service';

@Controller('api/admin/frameworks')
export class AdminFrameworkController {
  constructor(private readonly adminFrameworkService: AdminFrameworkService) {}

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<FrameworkEntity[]> {
    return this.adminFrameworkService.getFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<number> {
    return this.adminFrameworkService.countFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post()
  async createFramework(@Body() body: FrameworkDto): Promise<MessageDto> {
    const framework = await this.adminFrameworkService.createFramework(body);
    return { message: 'Framework created successfully', data: framework };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('frameworks/:id')
  async updateFramework(
    @Param('id') id: string,
    @Body() body: FrameworkDto,
  ): Promise<MessageDto> {
    await this.adminFrameworkService.updateFramework(Number(id), body);
    return { message: 'Framework updated successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete()
  async deleteFrameworks(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminFrameworkService.deleteFrameworks(
      ids.split(',').map(Number),
    );
    return { message: 'Frameworks deleted successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('icon')
  @UseInterceptors(FilesInterceptor('files', 1))
  async uploadFrameworkIcon(
    @Query('fid') fid: string,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.adminFrameworkService.uploadFrameworkIcon(Number(fid), files);
    return { message: 'Framework icon uploaded successfully' };
  }
  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async getFramework(@Param('id') id: string): Promise<FrameworkEntity> {
    return this.adminFrameworkService.getFramework(Number(id));
  }
}
