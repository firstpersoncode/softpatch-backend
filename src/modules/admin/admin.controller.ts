import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AdminEntity } from 'src/entities/admin/admin.entity';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import { MessageDto } from 'src/dtos/response.dtos';
import { Roles, RolesGuard } from 'src/guards/roles.guard';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import {
  AdminTestDto,
  FrameworkDto,
  FrameworksFiltersDto,
  InvitedUserDto,
  TestGeneratePromptDto,
  TestsFiltersDto,
  UsersFiltersDto,
} from './admin.dtos';
import { Session } from 'src/params/session.param';
import { ValidatorUsernameGuard } from 'src/guards/validator-username.guard';
import { ValidatorPasswordGuard } from 'src/guards/validator-password.guard';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequestPasswordService } from './admin-request-password.service';
import { AdminUsersService } from './admin-users.service';
import { SessionGuard } from 'src/guards/session.guard';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthStateGuard, AuthStates } from 'src/guards/auth-state.guard';
import { HeaderGuard } from 'src/guards/header.guard';
import { AdminRegisterGuard } from 'src/guards/admin-register.guard';
import { AdminRoles, AdminRolesGuard } from 'src/guards/admin_roles.guard';
import { ClientEntity } from 'src/entities/client/client.entity';
import { FilesInterceptor } from '@nestjs/platform-express';
import { SkillTestEntity } from 'src/entities/skill-test/skill-test.entity';
import { AdminTestService } from './admin-test.service';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { AdminFrameworkService } from './admin-framework.service';
import { AdminCustomFrameworkService } from './admin-custom-framework.service';
import { Response } from 'express';
import { getCookieName, isNotDev } from 'src/utils/helper';
import { AdminTestGenerateService } from './admin-test-generate.service';

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly adminRequestPasswordService: AdminRequestPasswordService,
    private readonly adminUsersService: AdminUsersService,
    private readonly adminTestService: AdminTestService,
    private readonly adminFrameworkService: AdminFrameworkService,
    private readonly adminCustomFrameworkService: AdminCustomFrameworkService,
    private readonly adminTestGenerateService: AdminTestGenerateService,
  ) {}

  @Roles(['admin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('session')
  async getSession(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
  ): Promise<
    SessionEntity & {
      user: UserEntity<AdminEntity>;
    }
  > {
    delete session.user.password;
    return session;
  }

  @UseGuards(
    HeaderGuard,
    AdminRegisterGuard,
    ValidatorUsernameGuard,
    ValidatorPasswordGuard,
  )
  @Post('signup')
  async signUp(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.adminAuthService.signUp(body);

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'Signup successfully', token, maxAge };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard, ValidatorPasswordGuard)
  @Post('signin')
  async signIn(
    @Body() body: UserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } = await this.adminAuthService.signIn(body);

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'Signin successfully', token, maxAge };
  }

  @Roles(['admin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard)
  @Get('signout')
  async signOut(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.adminAuthService.signOut(session);

    res.clearCookie(getCookieName('admin'));

    return { message: 'Logged out successfully' };
  }

  @UseGuards(HeaderGuard, ValidatorUsernameGuard)
  @Post('request-password')
  async requestPassword(
    @Body() body: UserEmailDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.adminRequestPasswordService.requestPassword(body);

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return { message: 'Request password successfully', token, maxAge };
  }

  @Roles(['admin'])
  @AuthStates(['request-password'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('request-password/verification')
  async requestPasswordVerification(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Body() body: OTPDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    const { token, maxAge } =
      await this.adminRequestPasswordService.requestPasswordVerification(
        session,
        body,
      );

    res.cookie(getCookieName('admin'), token, {
      maxAge: maxAge * 1000,
      httpOnly: true,
      secure: isNotDev(),
      sameSite: isNotDev() ? 'none' : 'strict',
    });

    return {
      message: 'Request password verification successfully',
      token,
      maxAge,
    };
  }

  @Roles(['admin'])
  @AuthStates(['request-password-verified'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AuthStateGuard,
    ValidatorPasswordGuard,
  )
  @Post('update-password')
  async updatePassword(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Body() body: UserPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MessageDto> {
    await this.adminRequestPasswordService.updatePassword(session, body);

    res.clearCookie(getCookieName('admin'));

    return { message: 'Password updated successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('users')
  async getUsers(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Query() filters: UsersFiltersDto,
  ): Promise<
    UserEntity<AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity>[]
  > {
    return this.adminUsersService.getUsers(session, filters);
  }

  @Roles(['admin'])
  @AdminRoles(['root'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AdminRolesGuard,
    AuthStateGuard,
    ValidatorUsernameGuard,
  )
  @Post('users')
  async inviteUser(@Body() body: InvitedUserDto): Promise<MessageDto> {
    await this.adminUsersService.inviteUser(body);
    return { message: 'User invited successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('users')
  async resendInvite(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminUsersService.resendInvite(ids.split(',').map(Number));
    return { message: 'Users reinvited successfully' };
  }

  @Roles(['admin'])
  @AdminRoles(['root'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AdminRolesGuard,
    AuthStateGuard,
  )
  @Delete('users')
  async deleteUsers(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminUsersService.deleteUsers(ids.split(',').map(Number));
    return { message: 'User deleted successfully' };
  }

  @Roles(['admin'])
  @AdminRoles(['root'])
  @AuthStates(['signin'])
  @UseGuards(
    HeaderGuard,
    SessionGuard,
    RolesGuard,
    AdminRolesGuard,
    AuthStateGuard,
  )
  @Delete('users/access')
  async revokeUsers(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminUsersService.revokeUsers(ids.split(',').map(Number));
    return { message: 'Users revoked successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('users/count')
  async countUsers(
    @Session('admin')
    session: SessionEntity & {
      user: UserEntity<AdminEntity>;
    },
    @Query() filters: UsersFiltersDto,
  ): Promise<number> {
    return this.adminUsersService.countUsers(session, filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests')
  async getTests(
    @Query() filters: TestsFiltersDto,
  ): Promise<SkillTestEntity[]> {
    return this.adminTestService.getTests(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Delete('tests')
  async deleteTests(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminTestService.deleteTests(ids.split(',').map(Number));
    return { message: 'Tests deleted successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('tests/count')
  async countTests(@Query() filters: TestsFiltersDto): Promise<number> {
    return this.adminTestService.countTests(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/create')
  async createTest(@Body() body: AdminTestDto): Promise<MessageDto> {
    const tasks = await this.adminTestService.createTest(body);
    return { message: 'Test created successfully', data: tasks };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('tests/files')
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
  @Get('tests/:id')
  async getTest(@Param('id') id: string): Promise<SkillTestEntity> {
    return this.adminTestService.getTest(Number(id));
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Put('tests/:id')
  async updateTest(
    @Param('id') id: string,
    @Body() body: AdminTestDto,
  ): Promise<MessageDto> {
    const tasks = await this.adminTestService.updateTest(Number(id), body);
    return { message: 'Test updated successfully', data: tasks };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('generate-tests/file')
  @UseInterceptors(FilesInterceptor('files', 10))
  async readFile(@UploadedFiles() files: Array<any>): Promise<MessageDto> {
    const fileAnalysis = await this.adminTestGenerateService.readFile(files);
    return { message: 'Test Files read successfully', data: fileAnalysis };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('generate-tests/test')
  async generateTest(@Body() body: TestGeneratePromptDto): Promise<MessageDto> {
    const plan = await this.adminTestGenerateService.generateTest(body);
    return { message: 'Test created successfully', data: plan };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('generate-tests/task')
  async generateTask(@Body() body: TestGeneratePromptDto): Promise<MessageDto> {
    const plan = await this.adminTestGenerateService.generateTask(body);
    return { message: 'Task created successfully', data: plan };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('generate-tests/question')
  async generateQuestion(
    @Body() body: TestGeneratePromptDto,
  ): Promise<MessageDto> {
    const plan = await this.adminTestGenerateService.generateQuestion(body);
    return { message: 'Question created successfully', data: plan };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('generate-tests/option')
  async generateOption(
    @Body() body: TestGeneratePromptDto,
  ): Promise<MessageDto> {
    const plan = await this.adminTestGenerateService.generateOption(body);
    return { message: 'Option created successfully', data: plan };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('frameworks')
  async getFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<FrameworkEntity[]> {
    return this.adminFrameworkService.getFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('frameworks/count')
  async countFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<number> {
    return this.adminFrameworkService.countFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('frameworks')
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
  @Delete('frameworks')
  async deleteFrameworks(@Query('ids') ids: string): Promise<MessageDto> {
    await this.adminFrameworkService.deleteFrameworks(
      ids.split(',').map(Number),
    );
    return { message: 'Frameworks deleted successfully' };
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('frameworks/icon')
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
  @Get('frameworks/:id')
  async getFramework(@Param('id') id: string): Promise<FrameworkEntity> {
    return this.adminFrameworkService.getFramework(Number(id));
  }

  // Custom frameworks routes
  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('custom-frameworks')
  async getCustomFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<FrameworkEntity[]> {
    return this.adminCustomFrameworkService.getFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Get('custom-frameworks/count')
  async countCustomFrameworks(
    @Query() filters: FrameworksFiltersDto,
  ): Promise<number> {
    return this.adminCustomFrameworkService.countFrameworks(filters);
  }

  @Roles(['admin'])
  @AuthStates(['signin'])
  @UseGuards(HeaderGuard, SessionGuard, RolesGuard, AuthStateGuard)
  @Post('custom-frameworks/promotes')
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
  @Put('custom-frameworks/replaces')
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
