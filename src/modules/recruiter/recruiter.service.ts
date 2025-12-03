import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
import { AgencyMemberRepository } from 'src/entities/agency/agency_member.entity';
import {
  CompanyEntity,
  CompanyRepository,
} from 'src/entities/company/company.entity';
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
    private readonly agencyRepository: AgencyRepository,
    private readonly agencyMemberRepository: AgencyMemberRepository,
    private readonly companyRepository: CompanyRepository,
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
    let agency: AgencyEntity = null;
    let company: CompanyEntity = null;
    try {
      agency = await this.getSelectedAgency(session, entity);
      company = await this.getSelectedCompany(session);
    } catch {
      // Handle error if needed
    }

    return { ...entity, agency, company };
  }

  async getSelectedAgency(session: TokenEntity, recruiter?: RecruiterEntity) {
    const tokenValue = session.value ? JSON.parse(session.value) : null;

    if (!recruiter) {
      recruiter = await this.getEntity(session);
    }

    if (!tokenValue?.agencyId) {
      return this._selectDefaultAgency(session, recruiter);
    }

    const agency = await this.agencyRepository.findOne({
      where: { id: tokenValue.agencyId },
      relations: { profile: true },
    });

    if (!agency) {
      return this._selectDefaultAgency(session, recruiter);
    }

    const membership = await this.agencyMemberRepository.findOne({
      where: {
        agency: { id: agency.id },
        recruiter: { id: recruiter.id },
      },
    });

    return { ...agency, member: membership };
  }

  private async _selectDefaultAgency(
    session: TokenEntity,
    recruiter: RecruiterEntity,
  ) {
    const firstAgencyMember = await this.agencyMemberRepository.findOne({
      where: { recruiter: { id: recruiter.id } },
      relations: { agency: { profile: true } },
      order: { created_at: 'ASC' },
    });

    if (firstAgencyMember) {
      const firstAgency = firstAgencyMember.agency;
      let tokenValue: any = {};
      tokenValue.agencyId = firstAgency.id;
      tokenValue.companyId = null;
      tokenValue = JSON.stringify(tokenValue);
      await this.tokenRepository.update(
        { id: session.id },
        { value: tokenValue },
      );
      session.value = tokenValue;
      return { ...firstAgency, member: firstAgencyMember };
    }

    return null;
  }

  async getSelectedCompany(session: TokenEntity) {
    const tokenValue = session.value ? JSON.parse(session.value) : null;

    if (!tokenValue?.agencyId) return null;

    if (!tokenValue.companyId) {
      return this._selectDefaultCompany(tokenValue.agencyId);
    }

    const company = await this.companyRepository.findOne({
      where: { id: tokenValue.companyId, agency: { id: tokenValue.agencyId } },
      relations: { profile: true },
    });

    if (!company) {
      return this._selectDefaultCompany(tokenValue.agencyId);
    }

    return company;
  }

  private async _selectDefaultCompany(agencyId: number) {
    const firstCompany = await this.companyRepository.findOne({
      where: { agency: { id: agencyId } },
      relations: { profile: true },
      order: { created_at: 'ASC' },
    });

    return firstCompany;
  }
}
