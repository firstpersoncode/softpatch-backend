import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import { TokenEntity } from 'src/entities/token.entity';
import { TalentRepository } from 'src/entities/talent/talent.entity';
import { AgencyLabelEntity } from 'src/entities/agency/agency_label.entity';
import {
  AgencyTalentGroupEntity,
  AgencyTalentGroupRepository,
} from 'src/entities/agency/agency_talent_group.entity';
import { AgencyTalentEntity } from 'src/entities/agency/agency_talent.entity';

export class TalentGroupDto {
  id?: number;
  name: string;
  labels?: AgencyLabelEntity[];
  talents?: AgencyTalentEntity[];
}

export class TalentFiltersDto {
  page?: number;
  limit?: number;

  search?: string;
  skills?: string;
  location?: string;
}

export class TalentGroupFiltersDto {
  page?: number;
  limit?: number;
  sort?: 'asc' | 'desc' | 'ASC' | 'DESC';
  sortBy?: string;

  search?: string;
  labels?: string;
}

@Injectable()
export class RecruiterTalentGroupService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly entityTransactionService: EntityTransactionService,

    private readonly talentRepository: TalentRepository,
    private readonly agencyTalentGroupRepository: AgencyTalentGroupRepository,
  ) {}

  async searchTalents(session: TokenEntity, filters: TalentFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;

    const queryBuilder = this.talentRepository
      .createQueryBuilder('talent')
      .leftJoin('talent.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.phonenumber',
        'user.last_login_at',
        'user.created_at',
      ])
      .leftJoinAndSelect('talent.profile', 'profile')
      .leftJoinAndSelect('talent.skills', 'skills')
      .leftJoinAndSelect('talent.experiences', 'experiences')
      .leftJoinAndSelect('experiences.frameworks', 'experience_frameworks')
      .leftJoinAndSelect('talent.projects', 'projects')
      .leftJoinAndSelect('projects.frameworks', 'project_frameworks')
      .leftJoinAndSelect('talent.resumes', 'resumes')
      .leftJoinAndSelect('skills.frameworks', 'skill_frameworks')
      .leftJoinAndSelect('skills.assessments', 'assessments')
      .orderBy('user.last_login_at', 'DESC');
    //   .where('talent.id NOT IN (:...talentIds)', {
    //     talentIds: talentGroup.talents.map((t) => t.id),
    //   });

    if (filters.skills) {
      queryBuilder.andWhere(
        '(skill_frameworks.id IN (:...frameworkIds) OR experience_frameworks.id IN (:...frameworkIds) OR project_frameworks.id IN (:...frameworkIds))',
        {
          frameworkIds: filters.skills.split(',').map(Number),
        },
      );
    }

    if (filters.location) {
      queryBuilder.andWhere('profile.country IN (:...locations)', {
        locations: filters.location.split(','),
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(profile.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    if (filters.skills) {
      queryBuilder
        .addSelect((subQuery) => {
          return subQuery
            .select('MAX(tsa.score)', 'max_score')
            .from('talent_skill_assessments', 'tsa')
            .innerJoin('talent_skills', 'ts', 'tsa.skillId = ts.id')
            .where('ts.talentId = talent.id');
        }, 'max_assessment_score')
        .orderBy('max_assessment_score', 'DESC');
    }

    if (filters.location) {
      queryBuilder
        .addSelect(
          'CASE WHEN profile.country = profile.nationality THEN 1 ELSE 0 END',
          'country_nationality_match',
        )
        .addOrderBy('country_nationality_match', 'DESC');
    }

    queryBuilder.skip((page - 1) * limit).take(limit);

    const talents = await queryBuilder.getMany();

    return talents;
  }

  async countSearchTalents(session: TokenEntity, filters: TalentFiltersDto) {
    const queryBuilder = this.talentRepository
      .createQueryBuilder('talent')
      .leftJoin('talent.user', 'user')
      .addSelect(['user.email'])
      .leftJoin('talent.profile', 'profile')
      .addSelect(['profile.country'])
      .leftJoin('talent.skills', 'skills')
      .leftJoin('skills.frameworks', 'frameworks');
    //   .where('talent.id NOT IN (:...talentIds)', {
    //     talentIds: talentGroup.talents.map((t) => t.id),
    //   });

    if (filters.skills) {
      queryBuilder.andWhere('frameworks.id IN (:...frameworkIds)', {
        frameworkIds: filters.skills.split(',').map(Number),
      });
    }

    if (filters.location) {
      queryBuilder.andWhere('profile.country IN (:...locations)', {
        locations: filters.location.split(','),
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(profile.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    const count = await queryBuilder.getCount();

    return count;
  }

  async getTalentGroups(session: TokenEntity, filters: TalentGroupFiltersDto) {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const sort = filters.sort || 'desc';
    const sortBy = filters.sortBy || 'created_at';

    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    const queryBuilder = this.agencyTalentGroupRepository
      .createQueryBuilder('talent_group')
      .leftJoinAndSelect('talent_group.agency', 'agency')
      .leftJoinAndSelect('talent_group.labels', 'labels')
      .leftJoinAndSelect('talent_group.talents', 'talents')
      .leftJoinAndSelect('talents.talent', 'talent')
      .leftJoin('talent.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.last_login_at',
        'user.created_at',
      ])
      .leftJoinAndSelect('talent.profile', 'profile')
      .leftJoinAndSelect('talent.skills', 'skills')
      .leftJoinAndSelect('talent.experiences', 'experiences')
      .leftJoinAndSelect('experiences.frameworks', 'experience_frameworks')
      .leftJoinAndSelect('talent.projects', 'projects')
      .leftJoinAndSelect('projects.frameworks', 'project_frameworks')
      .leftJoinAndSelect('talent.resumes', 'resumes')
      .leftJoinAndSelect('skills.frameworks', 'frameworks')
      .leftJoinAndSelect('skills.assessments', 'assessments')
      .where('agency.id = :agencyId', {
        agencyId: selectedAgency.id,
      });

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder
        .innerJoin('talent_group.labels', 'filterLabels')
        .andWhere('filterLabels.id IN (:...labelIds)', {
          labelIds: labels,
        });
    }

    if (filters.search) {
      queryBuilder.andWhere('talent_group.name ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    if (sortBy === 'talents') {
      queryBuilder
        .addSelect((subQuery) => {
          return subQuery
            .select('COUNT(at.id)', 'talent_count')
            .from('agency_talents', 'at')
            .where('at.groupId = talent_group.id');
        }, 'talent_count')
        .orderBy('talent_count', sort.toUpperCase() as 'ASC' | 'DESC');
    } else {
      queryBuilder.orderBy(
        `talent_group.${sortBy}`,
        sort.toUpperCase() as 'ASC' | 'DESC',
      );
    }

    const talentGroups = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return talentGroups;
  }

  async countTalentGroups(
    session: TokenEntity,
    filters: TalentGroupFiltersDto,
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    const queryBuilder = this.agencyTalentGroupRepository
      .createQueryBuilder('talent_group')
      .leftJoin('talent_group.agency', 'agency')
      .leftJoin('talent_group.labels', 'labels')
      .where('agency.id = :agencyId', {
        agencyId: selectedAgency.id,
      });

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder
        .innerJoin('talent_group.labels', 'filterLabels')
        .andWhere('filterLabels.id IN (:...labelIds)', {
          labelIds: labels,
        });
    }

    if (filters.search) {
      queryBuilder.andWhere('talent_group.name ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    const count = await queryBuilder.getCount();

    return count;
  }

  async createTalentGroup(
    session: TokenEntity,
    talentGroupData: TalentGroupDto,
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    // if ((selectedAgency as any).member.role !== 'owner') {
    //   throw new ForbiddenException('You do not have permission.');
    // }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterTalentGroupRepository = entityManager.getRepository(
        AgencyTalentGroupEntity,
      );
      const agencyLabelRepository =
        entityManager.getRepository(AgencyLabelEntity);

      const labels: AgencyLabelEntity[] =
        talentGroupData.labels?.filter((l) => l.id) ?? [];

      let newLabels = talentGroupData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await agencyLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            agency: selectedAgency,
          })),
        );
        labels.push(...newLabels);
      }

      const newTalentGroup = await recruiterTalentGroupRepository.save({
        name: talentGroupData.name,
        agency: selectedAgency,
        labels,
        talents: [],
      });

      if (talentGroupData.talents?.length) {
        const agencyTalentRepository =
          entityManager.getRepository(AgencyTalentEntity);
        await agencyTalentRepository.save(
          talentGroupData.talents.map((t) => ({
            talent: t,
            group: newTalentGroup,
            agency: selectedAgency,
          })),
        );
      }
    });
  }

  async updateTalentGroup(
    session: TokenEntity,
    talentGroupData: TalentGroupDto,
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    // if ((selectedAgency as any).member.role !== 'owner') {
    //   throw new ForbiddenException('You do not have permission.');
    // }

    const existingTalentGroup = await this.agencyTalentGroupRepository.findOne({
      where: {
        id: talentGroupData.id,
        agency: { id: selectedAgency.id },
      },
      relations: {
        talents: {
          talent: true,
        },
      },
    });

    if (!existingTalentGroup) {
      throw new NotFoundException('Talent Group not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const agencyTalentGroupRepository = entityManager.getRepository(
        AgencyTalentGroupEntity,
      );
      const agencyLabelRepository =
        entityManager.getRepository(AgencyLabelEntity);

      const labels: AgencyLabelEntity[] =
        talentGroupData.labels?.filter((l) => l.id) ?? [];

      let newLabels = talentGroupData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await agencyLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            agency: selectedAgency,
          })),
        );
        labels.push(...newLabels);
      }

      let talents = existingTalentGroup.talents;

      if (talentGroupData.talents?.length) {
        const agencyTalentRepository =
          entityManager.getRepository(AgencyTalentEntity);

        const newTalents = talentGroupData.talents.filter(
          (t) => !talents.find((et) => et.talent.id === t.id),
        );

        const removedTalents = talents.filter(
          (et) => !talentGroupData.talents.find((t) => t.id === et.talent.id),
        );

        if (newTalents.length > 0) {
          const addedTalents = await agencyTalentRepository.save(
            newTalents.map((t) => ({
              talent: t,
              group: existingTalentGroup,
              agency: selectedAgency,
            })),
          );
          talents = talents.concat(addedTalents);
        }

        if (removedTalents.length > 0) {
          await agencyTalentRepository.delete(removedTalents.map((t) => t.id));
          talents = talents.filter(
            (t) => !removedTalents.find((rt) => rt.talent.id === t.talent.id),
          );
        }
      }

      await agencyTalentGroupRepository.save({
        id: existingTalentGroup.id,
        name: talentGroupData.name,
        labels,
        talents,
        agency: selectedAgency,
      });
    });
  }

  async deleteTalentGroup(session: TokenEntity, talentGroupId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    // if ((selectedAgency as any).member.role !== 'owner') {
    //   throw new ForbiddenException('You do not have permission.');
    // }

    const existingTalentGroup = await this.agencyTalentGroupRepository.findOne({
      where: {
        id: talentGroupId,
        agency: { id: selectedAgency.id },
      },
    });

    if (!existingTalentGroup) {
      throw new NotFoundException('Talent Group not found.');
    }

    await this.agencyTalentGroupRepository.delete({
      id: existingTalentGroup.id,
    });
  }
}
