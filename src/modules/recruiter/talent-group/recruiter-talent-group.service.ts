import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import { TokenEntity } from 'src/entities/token.entity';
import {
  CompanyTalentGroupLabelEntity,
  CompanyTalentGroupLabelRepository,
} from 'src/entities/company/company_talent_group_label.entity';
import { In } from 'typeorm';
import { FrameworkRepository } from 'src/entities/framework.entity';
import { TalentRepository } from 'src/entities/talent/talent.entity';
import {
  CompanyTalentGroupEntity,
  CompanyTalentGroupRepository,
} from 'src/entities/company/company_talent_group.entity';
import { CompanyTalentEntity } from 'src/entities/company/company_talent.entity';

export class TalentGroupDto {
  id?: number;
  name: string;
  labels?: CompanyTalentGroupLabelEntity[];
  talents?: CompanyTalentEntity[];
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
    private readonly companyTalentGroupRepository: CompanyTalentGroupRepository,
    private readonly frameworkRepository: FrameworkRepository,
    private readonly companyTalentGroupLabelRepository: CompanyTalentGroupLabelRepository,
  ) {}

  async searchTalents(session: TokenEntity, filters: TalentFiltersDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    let frameworks = [];
    let locations = [];
    if (filters.skills) {
      frameworks = await this.frameworkRepository.find({
        where: { id: In(filters.skills.split(',').map(Number)) },
      });
    }

    if (filters.location) {
      locations = filters.location.split(',');
    }

    const queryBuilder = this.talentRepository
      .createQueryBuilder('talent')
      .leftJoin('talent.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.username',
        'user.last_login_at',
        'user.created_at',
      ])
      .leftJoinAndSelect('talent.profile', 'profile')
      .leftJoinAndSelect('talent.skills', 'skills')
      .leftJoinAndSelect('talent.experiences', 'experiences')
      .leftJoinAndSelect('skills.frameworks', 'frameworks')
      .leftJoinAndSelect('skills.assessments', 'assessments')
      .orderBy('user.last_login_at', 'DESC');
    //   .where('talent.id NOT IN (:...talentIds)', {
    //     talentIds: talentGroup.talents.map((t) => t.id),
    //   });

    if (frameworks.length > 0) {
      queryBuilder.andWhere('frameworks.id IN (:...frameworkIds)', {
        frameworkIds: frameworks.map((f) => f.id),
      });
    }

    if (locations.length > 0) {
      queryBuilder.andWhere('profile.country IN (:...locations)', {
        locations: locations,
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(profile.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    if (frameworks.length > 0) {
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

    if (locations.length > 0) {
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
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return 0;

    let frameworks = [];
    let locations = [];
    if (filters.skills) {
      frameworks = await this.frameworkRepository.find({
        where: { id: In(filters.skills.split(',').map(Number)) },
      });
    }

    if (filters.location) {
      locations = filters.location.split(',');
    }

    const queryBuilder = this.talentRepository
      .createQueryBuilder('talent')
      .leftJoin('talent.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.username',
        'user.last_login_at',
        'user.created_at',
      ])
      .leftJoinAndSelect('talent.profile', 'profile')
      .leftJoinAndSelect('talent.skills', 'skills')
      .leftJoinAndSelect('skills.frameworks', 'frameworks');
    //   .where('talent.id NOT IN (:...talentIds)', {
    //     talentIds: talentGroup.talents.map((t) => t.id),
    //   });

    if (frameworks.length > 0) {
      queryBuilder.andWhere('frameworks.id IN (:...frameworkIds)', {
        frameworkIds: frameworks.map((f) => f.id),
      });
    }

    if (locations.length > 0) {
      queryBuilder.andWhere('profile.country IN (:...locations)', {
        locations: locations,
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

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const queryBuilder = this.companyTalentGroupRepository
      .createQueryBuilder('talent_group')
      .leftJoinAndSelect('talent_group.labels', 'labels')
      .leftJoinAndSelect('talent_group.talents', 'talents')
      .leftJoinAndSelect('talents.talent', 'talent')
      .leftJoin('talent.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.username',
        'user.last_login_at',
        'user.created_at',
      ])
      .leftJoinAndSelect('talent.profile', 'profile')
      .leftJoinAndSelect('talent.skills', 'skills')
      .leftJoinAndSelect('talent.experiences', 'experiences')
      .leftJoinAndSelect('skills.frameworks', 'frameworks')
      .leftJoinAndSelect('skills.assessments', 'assessments')
      .where('talent_group.companyId = :companyId', {
        companyId: selectedCompany.id,
      });

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder.andWhere('labels.id IN (:...labelIds)', {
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
            .select('COUNT(ct.id)', 'talent_count')
            .from('company_talents', 'ct')
            .where('ct.groupId = talent_group.id');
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

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return 0;

    const queryBuilder = this.companyTalentGroupRepository
      .createQueryBuilder('talent_group')
      .leftJoinAndSelect('talent_group.labels', 'labels')
      .where('talent_group.companyId = :companyId', {
        companyId: selectedCompany.id,
      });

    if (filters.labels) {
      const labels = filters.labels.split(',').map(Number);
      queryBuilder.andWhere('labels.id IN (:...labelIds)', {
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

  async getTalentGroupLabels(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) return [];

    const labels = await this.companyTalentGroupLabelRepository.find({
      where: { company: { id: selectedCompany.id } },
    });

    return labels;
  }

  async createTalentGroup(
    session: TokenEntity,
    talentGroupData: TalentGroupDto,
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException(
        'You do not have a company selected. Please select a company to create a Talent Group.',
      );
    }

    if ((selectedCompany as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to create a Talent Group. Only owners can perform this action.',
      );
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const companyTalentGroupRepository = entityManager.getRepository(
        CompanyTalentGroupEntity,
      );
      const companyTalentGroupLabelRepository = entityManager.getRepository(
        CompanyTalentGroupLabelEntity,
      );

      const labels: CompanyTalentGroupLabelEntity[] =
        talentGroupData.labels?.filter((l) => l.id) ?? [];

      let newLabels = talentGroupData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await companyTalentGroupLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            company: selectedCompany,
          })),
        );
        labels.push(...newLabels);
      }

      const newTalentGroup = await companyTalentGroupRepository.save({
        name: talentGroupData.name,
        company: selectedCompany,
        labels,
        talents: [],
      });

      if (talentGroupData.talents?.length) {
        const companyTalentRepository =
          entityManager.getRepository(CompanyTalentEntity);
        await companyTalentRepository.save(
          talentGroupData.talents.map((t) => ({
            talent: t,
            group: newTalentGroup,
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

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException(
        'You do not have a company selected. Please select a company to update a Talent Group.',
      );
    }

    if ((selectedCompany as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to update a Talent Group. Only owners can perform this action.',
      );
    }

    const existingTalentGroup = await this.companyTalentGroupRepository.findOne(
      {
        where: {
          id: talentGroupData.id,
          company: { id: selectedCompany.id },
        },
        relations: {
          talents: {
            talent: true,
          },
        },
      },
    );

    if (!existingTalentGroup) {
      throw new NotFoundException('Talent Group not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const companyTalentGroupRepository = entityManager.getRepository(
        CompanyTalentGroupEntity,
      );
      const companyTalentGroupLabelRepository = entityManager.getRepository(
        CompanyTalentGroupLabelEntity,
      );

      const labels: CompanyTalentGroupLabelEntity[] =
        talentGroupData.labels?.filter((l) => l.id) ?? [];

      let newLabels = talentGroupData.labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await companyTalentGroupLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            company: selectedCompany,
          })),
        );
        labels.push(...newLabels);
      }

      let talents = existingTalentGroup.talents;

      if (talentGroupData.talents?.length) {
        const companyTalentRepository =
          entityManager.getRepository(CompanyTalentEntity);

        const newTalents = talentGroupData.talents.filter(
          (t) => !talents.find((et) => et.talent.id === t.id),
        );

        const removedTalents = talents.filter(
          (et) => !talentGroupData.talents.find((t) => t.id === et.talent.id),
        );

        if (newTalents.length > 0) {
          const addedTalents = await companyTalentRepository.save(
            newTalents.map((t) => ({
              talent: t,
              group: existingTalentGroup,
            })),
          );
          talents = talents.concat(addedTalents);
        }

        if (removedTalents.length > 0) {
          await companyTalentRepository.delete(removedTalents.map((t) => t.id));
          talents = talents.filter(
            (t) => !removedTalents.find((rt) => rt.talent.id === t.talent.id),
          );
        }
      }

      await companyTalentGroupRepository.save({
        id: existingTalentGroup.id,
        name: talentGroupData.name,
        labels,
        talents,
      });
    });
  }

  async deleteTalentGroup(session: TokenEntity, talentGroupId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException(
        'You do not have a company selected. Please select a company to delete a Talent Group.',
      );
    }

    if ((selectedCompany as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to delete a Talent Group. Only owners can perform this action.',
      );
    }

    const existingTalentGroup = await this.companyTalentGroupRepository.findOne(
      {
        where: {
          id: talentGroupId,
          company: { id: selectedCompany.id },
        },
      },
    );

    if (!existingTalentGroup) {
      throw new NotFoundException('Talent Group not found.');
    }

    await this.companyTalentGroupRepository.delete({
      id: existingTalentGroup.id,
    });
  }
}
