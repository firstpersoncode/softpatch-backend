import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RecruiterService } from '../recruiter.service';
import { OpeningRepository } from 'src/entities/opening/opening.entity';
import { TokenEntity } from 'src/entities/token.entity';
import { OpeningPipelineEntity } from 'src/entities/opening/opening_pipeline.entity';
import { In, LessThanOrEqual, MoreThanOrEqual, Not } from 'typeorm';
import { OpeningCandidateScheduleRepository } from 'src/entities/opening/opening_candidate_schedule.entity';
import { OpeningCandidateRepository } from 'src/entities/opening/opening_candidate.entity';
import { AgencyTalentGroupRepository } from 'src/entities/agency/agency_talent_group.entity';
import { trackMemory, logMemoryUsage } from 'src/utils/memory';

export class OpeningPipelineDto {
  id?: number;
  start_date: Date;
  end_date?: Date;
}

@Injectable()
export class RecruiterOpeningPipelineService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly openingRepository: OpeningRepository,
    private readonly openingCandidateRepository: OpeningCandidateRepository,
    private readonly openingCandidateScheduleRepository: OpeningCandidateScheduleRepository,
    private readonly agencyTalentGroupRepository: AgencyTalentGroupRepository,
  ) {}

  async getPipelineSchedules(
    session: TokenEntity,
    filters: { start_date: string; end_date: string },
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    // Track memory usage for this potentially heavy query
    const schedules = await trackMemory(
      async () => {
        return this.openingCandidateScheduleRepository.find({
          where: {
            candidate: {
              status: Not(In(['candidate', 'rejected'])),
              pipeline: {
                opening: {
                  agency: { id: selectedAgency.id },
                  company: { id: selectedCompany.id },
                },
              },
            },
            start_date: MoreThanOrEqual(new Date(filters.start_date)),
            end_date: LessThanOrEqual(new Date(filters.end_date)),
            status: In(['pending', 'confirmed']),
          },
          relations: {
            owner: { recruiter: { profile: true } },
            candidate: {
              talent: {
                profile: true,
              },
              pipeline: {
                opening: true,
              },
            },
          },
        });
      },
      'getPipelineSchedules',
      30, // Warn if > 30MB
    );

    schedules.forEach((schedule) => {
      if (schedule.owner) delete schedule.owner.password;
    });

    return schedules;
  }

  async getPipelineByOpeningId(
    session: TokenEntity,
    openingId: number,
  ): Promise<OpeningPipelineEntity> {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }
    const selectedCompany = recruiter.company;
    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    const opening = await this.openingRepository.findOne({
      where: {
        id: openingId,
        agency: { id: selectedAgency.id },
        company: { id: selectedCompany.id },
      },
      relations: {
        pipelines: true,
      },
      order: {
        pipelines: { created_at: 'DESC' },
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    // const pipeline = await this.openingPipelineRepository.findOne({
    //   where: { opening: { id: opening.id }, finished_at: IsNull() },
    // });

    const latestPipeline = opening.pipelines[0];

    if (!latestPipeline) {
      throw new NotFoundException('Pipeline not found for this opening.');
    }

    return latestPipeline;
  }

  async getOpeningPipelineCandidates(
    session: TokenEntity,
    filters: { labels: string; groups: string },
    pipelineId: number,
  ) {
    logMemoryUsage('Before getOpeningPipelineCandidates');

    let query = this.openingCandidateRepository
      .createQueryBuilder('candidate')
      .leftJoinAndSelect('candidate.talent', 'talent')
      .leftJoinAndSelect('talent.profile', 'profile')
      .leftJoinAndSelect('talent.skills', 'skills')
      .leftJoinAndSelect('skills.frameworks', 'skill_frameworks')
      .leftJoinAndSelect('talent.experiences', 'experiences')
      .leftJoinAndSelect('experiences.frameworks', 'experience_frameworks')
      .leftJoinAndSelect('talent.projects', 'projects')
      .leftJoinAndSelect('projects.frameworks', 'project_frameworks')
      .leftJoin('talent.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.phonenumber',
        'user.last_login_at',
        'user.created_at',
      ])
      .leftJoinAndSelect('talent.resumes', 'resumes')
      .leftJoinAndSelect('candidate.notes', 'notes')
      .leftJoin('notes.owner', 'owner')
      .addSelect([
        'owner.id',
        'owner.email',
        'owner.last_login_at',
        'owner.created_at',
      ])
      .leftJoinAndSelect('owner.talent', 'ownerTalent')
      .leftJoinAndSelect('owner.recruiter', 'ownerRecruiter')
      .leftJoinAndSelect('ownerTalent.profile', 'ownerTalentProfile')
      .leftJoinAndSelect('ownerRecruiter.profile', 'ownerRecruiterProfile')
      .leftJoinAndSelect('notes.files', 'files')
      .leftJoinAndSelect('candidate.schedules', 'schedules')
      .leftJoinAndSelect('schedules.assessment', 'schedule_assessment')
      .leftJoinAndSelect('schedule_assessment.assessment', 'assessment')
      .leftJoinAndSelect('candidate.labels', 'labels')
      .addOrderBy('notes.created_at', 'DESC')
      .addOrderBy('resumes.created_at', 'DESC')
      .where('candidate.pipelineId = :pipelineId', { pipelineId });

    if (filters.labels) {
      query = query
        .innerJoin('candidate.labels', 'filterLabels')
        .andWhere('filterLabels.id IN (:...labelIds)', {
          labelIds: filters.labels.split(','),
        });
    }

    // if (filters.groups) {
    //   query = query
    //     .innerJoin('talent.agencyTalents', 'agencyTalents')
    //     .innerJoin('agencyTalents.group', 'filterGroups')
    //     .andWhere('filterGroups.id IN (:...groupIds)', {
    //       groupIds: filters.groups.split(','),
    //     });
    // }

    // Track memory for the main query execution
    const _candidates = await trackMemory(
      async () => query.getMany(),
      'getOpeningPipelineCandidates.getMany',
      50, // Warn if > 50MB
    );

    let candidates = [];

    // Track memory for bulk group query (fixes N+1)
    await trackMemory(
      async () => {
        // Step 1: Collect all unique talent IDs
        const talentIds = _candidates
          .map((c) => c.talent.id)
          .filter((id, index, self) => self.indexOf(id) === index); // unique IDs

        // Step 2: Bulk query all groups for all talents at once
        const allGroups =
          talentIds.length > 0
            ? await this.agencyTalentGroupRepository
                .createQueryBuilder('group')
                .leftJoinAndSelect('group.talents', 'agencyTalents')
                .leftJoin('agencyTalents.talent', 'talent')
                .addSelect(['talent.id']) // Only select the talent ID we need
                .where('talent.id IN (:...talentIds)', { talentIds })
                .getMany()
            : [];

        // Step 3: Create a map of talentId -> groups for O(1) lookup
        const talentGroupsMap = new Map<
          number,
          Array<Omit<(typeof allGroups)[0], 'talents'>>
        >();
        for (const group of allGroups) {
          for (const agencyTalent of group.talents) {
            const talentId = agencyTalent.talent?.id;
            if (!talentId) continue; // Skip if talent is undefined

            if (!talentGroupsMap.has(talentId)) {
              talentGroupsMap.set(talentId, []);
            }
            // Add group without the talents relation to avoid circular data
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { talents: _talents, ...groupWithoutTalents } = group;
            talentGroupsMap.get(talentId).push(groupWithoutTalents);
          }
        }

        // Step 4: Build response with mapped groups (no more queries)
        for (const candidate of _candidates) {
          const groups = talentGroupsMap.get(candidate.talent.id) || [];

          const latestResume = candidate.talent.resumes?.[0];
          candidate.talent.resumes = latestResume ? [latestResume] : [];

          candidates.push({
            ...candidate,
            talent: {
              ...candidate.talent,
              user: {
                ...candidate.talent.user,
                password: undefined,
              },
            },
            groups,
          });
        }
      },
      'getOpeningPipelineCandidates.buildResponse',
      30, // Warn if > 30MB
    );

    if (filters.groups) {
      const groupIds = filters.groups.split(',').map(Number);
      candidates = candidates.filter((candidate) => {
        return candidate.groups.some((group) => groupIds.includes(group.id));
      });
    }

    logMemoryUsage('After getOpeningPipelineCandidates');

    return candidates;
  }

  async getOpeningPipelineGroups(session: TokenEntity, pipelineId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    const groups = await this.agencyTalentGroupRepository
      .createQueryBuilder('agency_talent_group')
      .innerJoin('agency_talent_group.agency', 'agency')
      .innerJoin('agency_talent_group.talents', 'agency_talent')
      .innerJoin('agency_talent.talent', 'talent')
      .innerJoin(
        'opening_candidates',
        'candidate',
        'candidate.talentId = talent.id',
      )
      .innerJoin(
        'opening_pipelines',
        'pipeline',
        'pipeline.id = candidate.pipelineId',
      )
      .where('agency.id = :agencyId AND pipeline.id = :pipelineId', {
        agencyId: selectedAgency.id,
        pipelineId,
      })
      // .andWhere('recruiter_talent_group.recruiterId = :recruiterId', {
      //   recruiterId: recruiter.id,
      // })
      .distinct(true)
      .getMany();

    return groups;
  }
}
