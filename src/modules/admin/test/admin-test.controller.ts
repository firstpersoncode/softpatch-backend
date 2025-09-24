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
import { AdminTestDto, TestsFiltersDto } from '../admin.dtos';
import { SessionGuard } from 'src/guards/session.guard';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { SkillTestEntity } from 'src/entities/skill-test/skill-test.entity';
import { AdminTestService } from './admin-test.service';

@Controller('api/admin/tests')
export class AdminTestController {
  constructor(private readonly adminTestService: AdminTestService) {}

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get()
  async getTests(
    @Query() filters: TestsFiltersDto,
  ): Promise<SkillTestEntity[]> {
    return this.adminTestService.getTests(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete()
  async deleteTests(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminTestService.deleteTests(ids.split(',').map(Number));
    return { message: 'Tests deleted successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('count')
  async countTests(@Query() filters: TestsFiltersDto): Promise<number> {
    return this.adminTestService.countTests(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('create')
  async createTest(@Body() body: AdminTestDto): Promise<MessageDto> {
    const tasks = await this.adminTestService.createTest(body);
    return { message: 'Test created successfully', data: tasks };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('files')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadTaskFiles(
    @Query('taskId') taskId: number,
    @UploadedFiles() files: Array<any>,
  ): Promise<MessageDto> {
    await this.adminTestService.uploadTaskFiles(taskId, files);
    return { message: 'Test Files saved successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get(':id')
  async getTest(@Param('id') id: string): Promise<SkillTestEntity> {
    return this.adminTestService.getTest(Number(id));
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put(':id')
  async updateTest(
    @Param('id') id: string,
    @Body() body: AdminTestDto,
  ): Promise<MessageDto> {
    const tasks = await this.adminTestService.updateTest(Number(id), body);
    return { message: 'Test updated successfully', data: tasks };
  }
}
