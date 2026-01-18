import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import { TokenEntity } from 'src/entities/token.entity';
import {
  TalentEntity,
  TalentRepository,
} from 'src/entities/talent/talent.entity';
import { AgencyLabelEntity } from 'src/entities/agency/agency_label.entity';
import {
  AgencyTalentGroupEntity,
  AgencyTalentGroupRepository,
} from 'src/entities/agency/agency_talent_group.entity';
import { AgencyTalentEntity } from 'src/entities/agency/agency_talent.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { TalentProfileEntity } from 'src/entities/talent/talent_profile.entity';
import { TalentExperienceEntity } from 'src/entities/talent/talent_experience.entity';
import { TalentProjectEntity } from 'src/entities/talent/talent_project.entity';
import { TalentSkillEntity } from 'src/entities/talent/talent_skill.entity';
import { FrameworkEntity } from 'src/entities/framework.entity';
import { TalentResumeEntity } from 'src/entities/talent/talent_resume.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { JWTService } from 'src/services/jwt.service';
import { THEME_PRIMARY_COLOR } from 'src/utils/const';
import { format } from 'date-fns';
import { RabbitMQService } from 'src/services/rabbitmq.service';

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

export class InvitedUserDto {
  email: string;
  phonenumber?: string;
  name: string;
  country?: string;
  nationality?: string;
  dob?: string;
  title?: string;
  experiences?: {
    title: string;
    company: string;
    start_year: string;
    end_year?: string;
    is_current?: boolean;
    description?: string;
    frameworks?: FrameworkEntity[];
  }[];
  projects?: {
    name: string;
    description?: string;
    start_year: string;
    end_year?: string;
    is_current?: boolean;
    link?: string;
    frameworks?: FrameworkEntity[];
  }[];
  skills?: {
    self_score: string;
    frameworks?: FrameworkEntity[];
  }[];
}
@Injectable()
export class RecruiterTalentGroupService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly entityTransactionService: EntityTransactionService,

    private readonly talentRepository: TalentRepository,
    private readonly agencyTalentGroupRepository: AgencyTalentGroupRepository,
    private readonly userRepository: UserRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly jwtService: JWTService,
    private readonly rabbitMqService: RabbitMQService,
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

  async inviteTalent(userTalent: InvitedUserDto) {
    const existingTalent = await this.userRepository.findOne({
      where: {
        email: userTalent.email,
      },
    });

    if (existingTalent) {
      throw new ForbiddenException('Talent with this email already exists.');
    }

    const now = new Date();
    const maxAge = 7 * 24 * 60 * 60; // 7 days in seconds
    let token: string;
    let talent: TalentEntity;

    await this.entityTransactionService.transaction(async (entityManager) => {
      const userRepository = entityManager.getRepository(UserEntity);

      const talentRepository = entityManager.getRepository(TalentEntity);

      const talentProfileRepository =
        entityManager.getRepository(TalentProfileEntity);

      const talentExperienceRepository = entityManager.getRepository(
        TalentExperienceEntity,
      );

      const talentProjectRepository =
        entityManager.getRepository(TalentProjectEntity);

      const talentSkillRepository =
        entityManager.getRepository(TalentSkillEntity);

      const user = await userRepository.save({
        email: userTalent.email,
        phonenumber: userTalent.phonenumber,
        entity_role: 'talent',
        email_verified: true,
      });

      talent = await talentRepository.save({
        user,
      });

      await talentProfileRepository.save({
        talent,
        name: userTalent.name,
        dob: userTalent.dob ? new Date(userTalent.dob) : null,
        country: userTalent.country || null,
        nationality: userTalent.nationality || null,
        title: userTalent.title || null,
      });

      if (userTalent.experiences && userTalent.experiences.length > 0) {
        for (const exp of userTalent.experiences) {
          await talentExperienceRepository.save({
            talent,
            title: exp.title,
            company: exp.company,
            start_year: exp.start_year,
            end_year: exp.end_year,
            is_current: exp.is_current || false,
            description: exp.description || null,
            frameworks: exp.frameworks || [],
          });
        }
      }

      if (userTalent.projects && userTalent.projects.length > 0) {
        for (const proj of userTalent.projects) {
          await talentProjectRepository.save({
            talent,
            name: proj.name,
            description: proj.description || null,
            start_year: proj.start_year,
            end_year: proj.end_year,
            is_current: proj.is_current || false,
            link: proj.link || null,
            frameworks: proj.frameworks || [],
          });
        }
      }

      if (userTalent.skills && userTalent.skills.length > 0) {
        for (const skill of userTalent.skills) {
          await talentSkillRepository.save({
            talent,
            self_score: Number(skill.self_score),
            frameworks: skill.frameworks || [],
          });
        }
      }

      const tokenRepository = entityManager.getRepository(TokenEntity);

      const _token = await tokenRepository.save({
        user,
        key: 'session',
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: 'talent',
          },
        },
        maxAge,
      );
    });

    try {
      await this.rabbitMqService.connect();
      await this.rabbitMqService.publish('email.send', {
        subject: 'You are invited!',
        to: userTalent.email,
        html: {
          header: 'You are invited to join as a Talent!',
          body: `<p style="text-align: center;">Hello ${userTalent.name},<br/><br/>You have been invited to join our platform as a Talent. Please click the button below to get started.</p>
          <div style="text-align: center; margin: 20px;">
            <a href="${process.env.FRONTEND_URL}/talent/profile/get-started#stoken=${token}" style="background-color: ${THEME_PRIMARY_COLOR}; color: white; padding: 10px 20px; text-align: center; text-decoration: none; display: inline-block; border-radius: 5px;">Get Started</a>
          </div>
          <p style="margin-top: 20px; text-align: center; font-size: 14px; color: #666">If you did not expect this invitation, please ignore this email.</p>`,
          banner: 'invitation.png',
        },
      });
    } catch (err) {
      console.error(err);
    }

    return { talent: talent.id };
  }

  async inviteTalentUploadResume(talentId: number, file: any): Promise<void> {
    if (!file) {
      throw new ForbiddenException('No file provided.');
    }

    const talent = await this.talentRepository.findOne({
      where: {
        id: talentId,
      },
      relations: {
        profile: true,
        user: true,
      },
    });

    if (!talent) {
      throw new NotFoundException('Talent not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const talentResumeRepository =
        entityManager.getRepository(TalentResumeEntity);

      try {
        const filename = `${format(new Date(), 'dd-MMM-yyyy')}_${talent?.profile?.name?.split(' ').join('_') || talent.user.email.split('@')[0].replace(/\./g, '_')}_Resume`;
        file.originalname = filename;

        const fileLocation = await this.s3UploaderService.uploadFile(file);

        await talentResumeRepository.save({
          name: file.originalname,
          location: fileLocation,
          talent,
        });
      } catch (err) {
        console.error(err);
      }
    });
  }

  async inviteTalentCheckEmail(email: string) {
    const existingTalent = await this.userRepository.findOne({
      where: {
        email,
      },
    });

    if (existingTalent) {
      throw new ForbiddenException('Talent with this email already exists.');
    }
  }
}
