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
import { TokenEntity } from 'src/entities/token.entity';
import { CacheService } from 'src/services/cache.service';
import {
  recruiterEntityCacheKey,
  recruiterAgencyCacheKey,
  recruiterCompanyCacheKey,
} from 'src/utils/cacheKeys';

@Injectable()
export class RecruiterService {
  constructor(
    private readonly recruiterRepository: RecruiterRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly agencyMemberRepository: AgencyMemberRepository,
    private readonly companyRepository: CompanyRepository,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Get just the recruiter entity (without agency/company) - cached independently
   */
  private async getRecruiterEntity(
    session: TokenEntity,
  ): Promise<RecruiterEntity> {
    const user = session.user;
    const cacheKey = recruiterEntityCacheKey(user.id);

    return this.cacheService.getOrSet(cacheKey, async () => {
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

      return entity;
    });
  }

  /**
   * Get full recruiter entity with agency and company
   */
  async getEntity(session: TokenEntity) {
    // Load recruiter entity first (cached)
    const entity = await this.getRecruiterEntity(session);

    // Then load agency and company (also cached separately)
    let agency: AgencyEntity = null;
    let company: CompanyEntity = null;
    try {
      agency = await this.getSelectedAgency(session, entity);
      company = await this.getSelectedCompany(session, entity);
    } catch {
      // Handle error if needed
    }

    return { ...entity, agency, company };
  }

  async getSelectedAgency(session: TokenEntity, recruiter?: RecruiterEntity) {
    const tokenState = session.state;

    if (!recruiter) {
      recruiter = await this.getRecruiterEntity(session);
    }

    if (!tokenState?.agencyId) {
      return this._selectDefaultAgency(session, recruiter);
    }

    const cacheKey = recruiterAgencyCacheKey(recruiter.id);

    return this.cacheService.getOrSet(cacheKey, async () => {
      const agency = await this.agencyRepository.findOne({
        where: { id: tokenState.agencyId },
        relations: { profile: true },
      });

      if (!agency) {
        return null;
      }

      const membership = await this.agencyMemberRepository.findOne({
        where: {
          agency: { id: agency.id },
          recruiter: { id: recruiter.id },
        },
      });

      return { ...agency, member: membership };
    });
  }

  private async _selectDefaultAgency(
    session: TokenEntity,
    recruiter: RecruiterEntity,
  ) {
    const cacheKey = recruiterAgencyCacheKey(recruiter.id);

    const firstAgencyMember = await this.cacheService.getOrSet(
      cacheKey,
      async () => {
        const agencyMember = await this.agencyMemberRepository.findOne({
          where: { recruiter: { id: recruiter.id } },
          relations: { agency: { profile: true } },
          order: { created_at: 'ASC' },
        });

        if (agencyMember) {
          const firstAgency = agencyMember.agency;
          return { ...firstAgency, member: agencyMember };
        }

        return null;
      },
    );

    return firstAgencyMember;
  }

  async getSelectedCompany(session: TokenEntity, recruiter?: RecruiterEntity) {
    const tokenState = session.state;

    if (!recruiter) {
      recruiter = await this.getRecruiterEntity(session);
    }

    if (!tokenState?.agencyId) return null;

    if (!tokenState.companyId) {
      return this._selectDefaultCompany(session, recruiter);
    }

    const cacheKey = recruiterCompanyCacheKey(recruiter.id);

    return this.cacheService.getOrSet(cacheKey, async () => {
      const company = await this.companyRepository.findOne({
        where: {
          id: tokenState.companyId,
          agency: { id: tokenState.agencyId },
        },
        relations: { profile: true },
      });

      return company;
    });
  }

  private async _selectDefaultCompany(
    session: TokenEntity,
    recruiter: RecruiterEntity,
  ) {
    const tokenState = session.state;

    const cacheKey = recruiterCompanyCacheKey(recruiter.id);

    const firstCompany = await this.cacheService.getOrSet(
      cacheKey,
      async () => {
        const company = await this.companyRepository.findOne({
          where: { agency: { id: tokenState.agencyId } },
          relations: { profile: true },
          order: { created_at: 'ASC' },
        });

        return company;
      },
    );

    return firstCompany;
  }
}
