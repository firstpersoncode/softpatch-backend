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
    const tokenState = session.state;

    if (!recruiter) {
      recruiter = await this.getEntity(session);
    }

    if (!tokenState?.agencyId) {
      return this._selectDefaultAgency(session, recruiter);
    }

    const agency = await this.agencyRepository.findOne({
      where: { id: tokenState.agencyId },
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
      const tokenState: any = {};
      tokenState.agencyId = firstAgency.id;
      tokenState.companyId = null;
      await this.tokenRepository.update(
        { id: session.id },
        { state: tokenState },
      );
      session.state = tokenState;
      return { ...firstAgency, member: firstAgencyMember };
    }

    return null;
  }

  async getSelectedCompany(session: TokenEntity) {
    const tokenState = session.state;

    if (!tokenState?.agencyId) return null;

    if (!tokenState.companyId) {
      return this._selectDefaultCompany(tokenState.agencyId);
    }

    const company = await this.companyRepository.findOne({
      where: { id: tokenState.companyId, agency: { id: tokenState.agencyId } },
      relations: { profile: true },
    });

    if (!company) {
      return this._selectDefaultCompany(tokenState.agencyId);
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
