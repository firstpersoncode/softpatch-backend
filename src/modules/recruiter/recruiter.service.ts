import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CompanyEntity,
  CompanyRepository,
} from 'src/entities/company/company.entity';
import { CompanyMemberRepository } from 'src/entities/company/company_member.entity';
import {
  RecruiterEntity,
  RecruiterRepository,
} from 'src/entities/recruiter/recruiter.entity';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';

@Injectable()
export class RecruiterService {
  constructor(
    private readonly recruiterRepository: RecruiterRepository,
    private readonly tokenRepository: TokenRepository,
    private readonly companyRepository: CompanyRepository,
    private readonly companyMemberRepository: CompanyMemberRepository,
  ) {}

  async getEntity(session: TokenEntity) {
    const user = session.user;
    const entity = await this.recruiterRepository.findOne({
      where: { user: { id: user.id } },
      relations: {
        profile: true,
        // companies: { company: true },
      },
      // order: {
      //   companies: {
      //     created_at: 'DESC',
      //   },
      // },
    });

    if (!entity) {
      throw new NotFoundException('Recruiter entity not found.');
    }

    let company: CompanyEntity = null;
    try {
      company = await this.getSelectedCompany(session, entity);
    } catch {
      // Handle error if needed
    }

    return { ...entity, company };
  }

  async getSelectedCompany(session: TokenEntity, recruiter?: RecruiterEntity) {
    const companyId = Number(session.value);

    if (!recruiter) {
      recruiter = await this.getEntity(session);
    }

    if (!companyId) {
      return this._selectDefaultCompany(session, recruiter);
    }

    const company = await this.companyRepository.findOne({
      where: { id: companyId },
    });

    if (!company) {
      return this._selectDefaultCompany(session, recruiter);
    }

    const membership = await this.companyMemberRepository.findOne({
      where: {
        company: { id: company.id },
        recruiter: { id: recruiter.id },
      },
    });

    return { ...company, member: membership };
  }

  private async _selectDefaultCompany(
    session: TokenEntity,
    recruiter: RecruiterEntity,
  ) {
    const firstCompanyMember = await this.companyMemberRepository.findOne({
      where: { recruiter: { id: recruiter.id } },
      relations: { company: true },
      order: { created_at: 'ASC' },
    });

    if (firstCompanyMember) {
      const firstCompany = firstCompanyMember.company;
      await this.tokenRepository.update(
        { id: session.id },
        { value: String(firstCompany.id) },
      );
      return { ...firstCompany, member: firstCompanyMember };
    }

    return null;
  }
}
