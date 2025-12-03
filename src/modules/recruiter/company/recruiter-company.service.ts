import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import {
  CompanyEntity,
  CompanyRepository,
} from 'src/entities/company/company.entity';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import {
  CompanyProfileEntity,
  CompanyProfileRepository,
} from 'src/entities/company/company_profile.entity';

export class CompanyDto {
  id?: number;
  name: string;
  website?: string;
  email: string;
  address?: string;
  country?: string;
}

@Injectable()
export class RecruiterCompanyService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly companyRepository: CompanyRepository,
    private readonly companyProfileRepository: CompanyProfileRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly tokenRepository: TokenRepository,
  ) {}

  async getCompanies(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const companies = await this.companyRepository.find({
      where: { agency: { id: selectedAgency.id } },
      relations: { profile: true },
    });

    return companies;
  }

  async createCompany(session: TokenEntity, companyData: CompanyDto) {
    const recruiter = await this.recruiterService.getEntity(session);
    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const isOwner = (selectedAgency as any).member.role === 'owner';

    if (!isOwner) {
      throw new ForbiddenException('You do not have permission.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const companyRepository = entityManager.getRepository(CompanyEntity);
      const companyProfileRepository =
        entityManager.getRepository(CompanyProfileEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);

      const company = await companyRepository.save({
        agency: selectedAgency,
      });

      await companyProfileRepository.save({
        name: companyData.name,
        website: companyData.website,
        email: companyData.email,
        address: companyData.address,
        country: companyData.country,
        company,
      });

      const tokenValue = JSON.parse(session.value);
      tokenValue.companyId = company.id;

      await tokenRepository.update(
        { id: session.id },
        { value: JSON.stringify(tokenValue) },
      );
    });
  }

  async updateCompany(session: TokenEntity, companyData: CompanyDto) {
    const recruiter = await this.recruiterService.getEntity(session);
    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const isOwner = (selectedAgency as any).member.role === 'owner';

    if (!isOwner) {
      throw new ForbiddenException('You do not have permission.');
    }

    const company = await this.companyRepository.findOne({
      where: {
        id: companyData.id,
        agency: { id: selectedAgency.id },
      },
      relations: { profile: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found.');
    }

    if (!company.profile) {
      await this.companyProfileRepository.save({
        name: companyData.name,
        website: companyData.website,
        email: companyData.email,
        address: companyData.address,
        country: companyData.country,
        company,
      });
    } else {
      await this.companyProfileRepository.update(
        { id: company.profile.id },
        {
          name: companyData.name,
          website: companyData.website,
          email: companyData.email,
          address: companyData.address,
          country: companyData.country,
        },
      );
    }
  }

  async deleteCompany(session: TokenEntity, companyId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const isOwner = (selectedAgency as any).member.role === 'owner';

    if (!isOwner) {
      throw new ForbiddenException('You do not have permission.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const companyRepository = entityManager.getRepository(CompanyEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);

      await companyRepository.delete({ id: companyId });

      const tokenValue = JSON.parse(session.value);
      tokenValue.companyId = null;

      await tokenRepository.update(
        { id: session.id },
        { value: JSON.stringify(tokenValue) },
      );
    });
  }

  async selectCompany(session: TokenEntity, companyId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const selectedCompany = await this.companyRepository.findOne({
      where: { id: companyId, agency: { id: selectedAgency.id } },
    });

    if (!selectedCompany) {
      throw new NotFoundException('Company not found.');
    }

    const tokenValue = JSON.parse(session.value);
    tokenValue.companyId = selectedCompany.id;

    await this.tokenRepository.update(
      { id: session.id },
      { value: JSON.stringify(tokenValue) },
    );
  }
}
