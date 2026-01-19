import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SessionToken } from 'src/modules/session/session-token.param';
import { SessionGuard } from 'src/modules/session/session.guard';
import { UserRole, UserRoleGuard } from 'src/modules/user/user-role.guard';
import { USER_COOKIE_NAME } from 'src/utils/const';
import { TokenEntity } from 'src/entities/token.entity';
import {
  CompanyDto,
  RecruiterCompanyService,
} from './recruiter-company.service';
import { MessageDto } from 'src/dtos/response.dtos';
import { CompanyEntity } from 'src/entities/company/company.entity';
import { RecruiterService } from '../recruiter.service';

@Controller('api/recruiter/company')
export class RecruiterCompanyController {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly recruiterCompanyService: RecruiterCompanyService,
  ) {}

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get()
  async getCompanies(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<CompanyEntity[]> {
    return this.recruiterCompanyService.getCompanies(session);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Post()
  async createCompany(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    company: CompanyDto,
  ): Promise<MessageDto> {
    await this.recruiterCompanyService.createCompany(session, company);
    return { message: 'Company created successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Put()
  async updateCompany(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Body()
    company: CompanyDto,
  ): Promise<MessageDto> {
    await this.recruiterCompanyService.updateCompany(session, company);
    return { message: 'Company updated successfully.' };
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('selected')
  async getSelectedCompany(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
  ): Promise<CompanyEntity> {
    const agency = await this.recruiterService.getSelectedAgency(session);
    return this.recruiterService.getSelectedCompany(session, agency);
  }

  @UserRole('recruiter')
  @UseGuards(SessionGuard, UserRoleGuard)
  @Get('switch')
  async selectCompany(
    @SessionToken(USER_COOKIE_NAME) session: TokenEntity,
    @Query('companyId') companyId: string,
  ): Promise<MessageDto> {
    await this.recruiterCompanyService.selectCompany(
      session,
      Number(companyId),
    );

    return { message: 'Company switched successfully.' };
  }
}
