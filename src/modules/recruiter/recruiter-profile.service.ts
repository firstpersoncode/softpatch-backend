import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from './recruiter.service';
import { CompanyEntity } from 'src/entities/company/company.entity';
import { RecruiterProfileEntity } from 'src/entities/recruiter/recruiter_profile.entity';
import {
  CompanyDto,
  RecruiterCompanyService,
} from './company/recruiter-company.service';
import { CompanyMemberEntity } from 'src/entities/company/company_member.entity';
import { TokenEntity } from 'src/entities/token.entity';

export class ProfileDto {
  name: string;
  title: string;
  contact_email: string;
  company: CompanyDto;
}

@Injectable()
export class RecruiterProfileService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly recruiterCompanyService: RecruiterCompanyService,
    private readonly entityTransactionService: EntityTransactionService,
  ) {}

  async saveProfile(session: TokenEntity, profile: ProfileDto): Promise<void> {
    const recruiter = await this.recruiterService.getEntity(session);
    if (!recruiter) {
      throw new NotFoundException('Recruiter entity not found.');
    }

    const currentProfile = recruiter.profile;
    const _profile = {
      name: profile.name,
      title: profile.title,
      contact_email: profile.contact_email,
    };

    await this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterProfileRepository = entityManager.getRepository(
        RecruiterProfileEntity,
      );

      if (!currentProfile) {
        await recruiterProfileRepository.save({
          ..._profile,
          recruiter,
        });
      } else {
        await recruiterProfileRepository.update(
          { id: currentProfile.id },
          _profile,
        );
      }

      if (profile.company) {
        await this.recruiterCompanyService.saveData(
          {
            recruiter,
            company: profile.company,
          },
          entityManager.getRepository(CompanyEntity),
          entityManager.getRepository(CompanyMemberEntity),
        );
      }
    });
  }
}
