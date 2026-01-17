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
import { OpeningCandidateNoteRepository } from 'src/entities/opening/opening_candidate_note.entity';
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
    private readonly openingCandidateNoteRepository: OpeningCandidateNoteRepository,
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
          order: { start_date: 'ASC' }, // Order by start date ascending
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

    // Simplified query - removed heavy joins for notes and schedules
    // These will be loaded separately with just the latest per candidate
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
      .leftJoinAndSelect('candidate.labels', 'labels')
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

    // Track memory for bulk queries (fixes N+1 for groups, notes, schedules)
    await trackMemory(
      async () => {
        // Collect candidate IDs and talent IDs
        const candidateIds = _candidates.map((c) => c.id);
        const talentIds = _candidates
          .map((c) => c.talent.id)
          .filter((id, index, self) => self.indexOf(id) === index); // unique IDs

        // Bulk query 1: Get all groups for all talents
        const allGroups =
          talentIds.length > 0
            ? await this.agencyTalentGroupRepository
                .createQueryBuilder('group')
                .leftJoinAndSelect('group.talents', 'agencyTalents')
                .leftJoin('agencyTalents.talent', 'talent')
                .addSelect(['talent.id'])
                .where('talent.id IN (:...talentIds)', { talentIds })
                .getMany()
            : [];

        // Bulk query 2: Get latest note per candidate (type = 'note')
        const latestNotes =
          candidateIds.length > 0
            ? await this.openingCandidateNoteRepository
                .createQueryBuilder('note')
                .leftJoin('note.candidate', 'candidate')
                .addSelect(['candidate.id'])
                .leftJoinAndSelect('note.owner', 'owner')
                .leftJoinAndSelect('owner.talent', 'ownerTalent')
                .leftJoinAndSelect('owner.recruiter', 'ownerRecruiter')
                .leftJoinAndSelect('ownerTalent.profile', 'ownerTalentProfile')
                .leftJoinAndSelect(
                  'ownerRecruiter.profile',
                  'ownerRecruiterProfile',
                )
                .where(
                  (qb) => {
                    const subQuery = qb
                      .subQuery()
                      .select('MAX(n.created_at)')
                      .from('opening_candidate_notes', 'n')
                      .where('n.candidateId = note.candidateId')
                      .andWhere("n.type = 'note'")
                      .getQuery();
                    return `note.candidateId IN (:...candidateIds) AND note.type = 'note' AND note.created_at = ${subQuery}`;
                  },
                  { candidateIds },
                )
                .getMany()
            : [];

        // Bulk query 3: Get latest log per candidate (type = 'log')
        const latestLogs =
          candidateIds.length > 0
            ? await this.openingCandidateNoteRepository
                .createQueryBuilder('note')
                .leftJoin('note.candidate', 'candidate')
                .addSelect(['candidate.id'])
                .leftJoinAndSelect('note.owner', 'owner')
                .leftJoinAndSelect('owner.talent', 'ownerTalent')
                .leftJoinAndSelect('owner.recruiter', 'ownerRecruiter')
                .leftJoinAndSelect('ownerTalent.profile', 'ownerTalentProfile')
                .leftJoinAndSelect(
                  'ownerRecruiter.profile',
                  'ownerRecruiterProfile',
                )
                .where(
                  (qb) => {
                    const subQuery = qb
                      .subQuery()
                      .select('MAX(n.created_at)')
                      .from('opening_candidate_notes', 'n')
                      .where('n.candidateId = note.candidateId')
                      .andWhere("n.type = 'log'")
                      .getQuery();
                    return `note.candidateId IN (:...candidateIds) AND note.type = 'log' AND note.created_at = ${subQuery}`;
                  },
                  { candidateIds },
                )
                .getMany()
            : [];

        // Bulk query 4: Get latest schedule per candidate
        const latestSchedules =
          candidateIds.length > 0
            ? await this.openingCandidateScheduleRepository
                .createQueryBuilder('schedule')
                .leftJoin('schedule.candidate', 'candidate')
                .addSelect(['candidate.id'])
                .leftJoinAndSelect('schedule.assessment', 'schedule_assessment')
                .leftJoinAndSelect(
                  'schedule_assessment.assessment',
                  'assessment',
                )
                .where(
                  (qb) => {
                    const subQuery = qb
                      .subQuery()
                      .select('MAX(s.created_at)')
                      .from('opening_candidate_schedules', 's')
                      .where('s.candidateId = schedule.candidateId')
                      .getQuery();
                    return `schedule.candidateId IN (:...candidateIds) AND schedule.created_at = ${subQuery}`;
                  },
                  { candidateIds },
                )
                .getMany()
            : [];

        // Create lookup maps
        const talentGroupsMap = new Map<
          number,
          Array<Omit<(typeof allGroups)[0], 'talents'>>
        >();
        for (const group of allGroups) {
          for (const agencyTalent of group.talents) {
            const talentId = agencyTalent.talent?.id;
            if (!talentId) continue;

            if (!talentGroupsMap.has(talentId)) {
              talentGroupsMap.set(talentId, []);
            }
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { talents: _talents, ...groupWithoutTalents } = group;
            talentGroupsMap.get(talentId).push(groupWithoutTalents);
          }
        }

        const latestNoteMap = new Map(
          latestNotes.map((note) => {
            // Remove password from owner
            if (note.owner) {
              delete note.owner.password;
            }
            return [note.candidate.id, note];
          }),
        );

        const latestLogMap = new Map(
          latestLogs.map((log) => {
            // Remove password from owner
            if (log.owner) {
              delete log.owner.password;
            }
            return [log.candidate.id, log];
          }),
        );

        const latestScheduleMap = new Map(
          latestSchedules.map((schedule) => [schedule.candidate.id, schedule]),
        );

        // Build response with all mapped data
        for (const candidate of _candidates) {
          const groups = talentGroupsMap.get(candidate.talent.id) || [];
          const latestNote = latestNoteMap.get(candidate.id) || null;
          const latestLog = latestLogMap.get(candidate.id) || null;
          const latestSchedule = latestScheduleMap.get(candidate.id) || null;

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
            notes: [latestNote].filter(Boolean),
            schedules: [latestSchedule].filter(Boolean),
            logs: [latestLog].filter(Boolean),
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

  // TODO: breakdown and split queiries from getOpeningPipelineCandidates, and let per candidate scope load its own data from here

  // PER CANDIDATE SCOPES

  // get candidate logs

  // get candidate schedules

  // get candidate notes
}
