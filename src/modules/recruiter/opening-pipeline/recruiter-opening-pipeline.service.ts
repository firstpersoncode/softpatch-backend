import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import { OpeningRepository } from 'src/entities/opening/opening.entity';
import { TokenEntity } from 'src/entities/token.entity';
import {
  OpeningPipelineEntity,
  OpeningPipelineRepository,
} from 'src/entities/opening/opening_pipeline.entity';
import { In, IsNull, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import {
  OpeningCandidateScheduleEntity,
  OpeningCandidateScheduleRepository,
} from 'src/entities/opening/opening_candidate_schedule.entity';
import {
  OpeningCandidateEntity,
  OpeningCandidateRepository,
} from 'src/entities/opening/opening_candidate.entity';
import {
  OpeningCandidateNoteEntity,
  OpeningCandidateNoteRepository,
} from 'src/entities/opening/opening_candidate_note.entity';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { OpeningCandidateNoteFileEntity } from 'src/entities/opening/opening_candidate_note_file.entity';
import { S3UploaderService } from 'src/services/s3-uploader.service';
import { OpeningCandidateAssessmentEntity } from 'src/entities/opening/opening_candidate_assessment.entity';
import { AssessmentEntity } from 'src/entities/assessment/assessment.entity';
import { isBefore } from 'date-fns';
import { AgencyLabelEntity } from 'src/entities/agency/agency_label.entity';
import {
  AgencyTalentGroupEntity,
  AgencyTalentGroupRepository,
} from 'src/entities/agency/agency_talent_group.entity';
import { AgencyTalentEntity } from 'src/entities/agency/agency_talent.entity';
import { RecruiterCalendarEntity } from 'src/entities/recruiter/recruiter_calendar.entity';
import { GoogleService } from 'src/services/google.service';
import { GithubService } from 'src/services/github.service';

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
    private readonly openingPipelineRepository: OpeningPipelineRepository,
    private readonly openingCandidateRepository: OpeningCandidateRepository,
    private readonly openingCandidateScheduleRepository: OpeningCandidateScheduleRepository,
    private readonly agencyTalentGroupRepository: AgencyTalentGroupRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly openingCandidateNoteRepository: OpeningCandidateNoteRepository,
    private readonly s3UploaderService: S3UploaderService,
    private readonly googleService: GoogleService,
    private readonly githubService: GithubService,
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

    const schedules = await this.openingCandidateScheduleRepository.find({
      where: {
        candidate: {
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

    schedules.forEach((schedule) => {
      if (schedule.owner) schedule.owner.password = undefined;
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

    const _candidates = await query.getMany();

    let candidates = [];

    for (const candidate of _candidates) {
      const groups = await this.agencyTalentGroupRepository.find({
        where: {
          talents: { talent: { id: candidate.talent.id } },
        },
      });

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

    if (filters.groups) {
      const groupIds = filters.groups.split(',').map(Number);
      candidates = candidates.filter((candidate) => {
        return candidate.groups.some((group) => groupIds.includes(group.id));
      });
    }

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

  /** ======================== ACTIONS ======================== */

  async createOpeningPipeline(
    session: TokenEntity,
    openingPipelineData: {
      id: number;
      start_date: string;
      end_date?: string;
    },
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    if ((selectedAgency as any).member.role !== 'owner') {
      throw new ForbiddenException(
        'You do not have permission to create an opening pipeline.',
      );
    }

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    const opening = await this.openingRepository.findOne({
      where: {
        id: openingPipelineData.id,
        agency: { id: selectedAgency.id },
        company: { id: selectedCompany.id },
      },
    });

    if (!opening) {
      throw new NotFoundException('Opening not found.');
    }

    const hasActivePipeline = await this.openingPipelineRepository.findOne({
      where: {
        opening: { id: opening.id },
        finished_at: IsNull(),
      },
    });

    if (hasActivePipeline) {
      throw new ForbiddenException(
        'An active pipeline already exists for this opening.',
      );
    }

    await this.openingPipelineRepository.save({
      start_date: new Date(openingPipelineData.start_date),
      end_date: openingPipelineData.end_date
        ? new Date(openingPipelineData.end_date)
        : null,
      opening,
    });
  }

  async finishOpeningPipeline(session: TokenEntity, pipelineId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    if ((selectedAgency as any).member.role !== 'owner') {
      throw new ForbiddenException('You do not have permission.');
    }

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    await this.openingPipelineRepository.update(
      {
        id: activePipeline.id,
      },
      {
        finished_at: new Date(),
      },
    );

    // TODO: Notify talents about pipeline completion, those who were not selected, send rejection email.
  }

  async updateOpeningPipelineDates(
    session: TokenEntity,
    pipelineId: number,
    data: { start_date?: string; end_date?: string },
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    if ((selectedAgency as any).member.role !== 'owner') {
      throw new ForbiddenException('You do not have permission.');
    }

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    if (!data.start_date) {
      throw new ForbiddenException('No start date provided to update.');
    }

    if (
      data.end_date &&
      data.end_date !== null &&
      isBefore(new Date(data.end_date), new Date(data.start_date))
    ) {
      throw new ForbiddenException('End date cannot be before start date.');
    }

    const dates: any = {};
    dates.start_date = new Date(data.start_date);

    if (data.end_date || data.end_date === null) {
      dates.end_date = data.end_date
        ? new Date(data.end_date)
        : activePipeline.end_date
          ? null
          : activePipeline.end_date;
    }

    await this.openingPipelineRepository.update(
      { id: activePipeline.id },
      {
        ...dates,
      },
    );
  }

  async addTalentsAsCandidatePipeline(
    session: TokenEntity,
    pipelineId: number,
    talentIds: number[],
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
      relations: {
        candidates: {
          talent: true,
        },
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const existingCandidates = activePipeline.candidates;

    const existingTalentIds = existingCandidates.map(
      (candidate) => candidate.talent.id,
    );

    const newTalentIds = talentIds.filter(
      (id) => !existingTalentIds.includes(id),
    );

    const comingBackTalentIds = talentIds.filter((id) =>
      existingTalentIds.includes(id),
    );

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingCandidateRepository = entityManager.getRepository(
        OpeningCandidateEntity,
      );
      const openingCandidateNoteRepository = entityManager.getRepository(
        OpeningCandidateNoteEntity,
      );
      const talentRepository = entityManager.getRepository(TalentEntity);

      if (newTalentIds.length > 0) {
        for (const talentId of newTalentIds) {
          const talent = await talentRepository.findOne({
            where: { id: talentId },
          });

          if (!talent) throw new NotFoundException('Talent not found.');

          const newCandidate = await openingCandidateRepository.save({
            pipeline: activePipeline,
            talent,
          });

          await openingCandidateNoteRepository.save({
            candidate: newCandidate,
            type: 'log',
            data: {
              status: 'pending',
              message: 'Talent added as candidate to the pipeline.',
            },
            owner: session.user,
          });
        }
      }

      if (comingBackTalentIds.length > 0) {
        for (const talentId of comingBackTalentIds) {
          const candidate = existingCandidates.find(
            (c) => c.talent.id === talentId,
          );

          if (candidate.status !== 'candidate') {
            await openingCandidateRepository.update(
              { id: candidate.id },
              { status: 'candidate' },
            );

            await openingCandidateNoteRepository.save({
              candidate,
              type: 'log',
              data: {
                status: 'pending',
                message: 'Talent re-added as candidate to the pipeline.',
              },
              owner: session.user,
            });
          }
        }
      }
    });
  }

  async acceptCandidatesPipeline(
    session: TokenEntity,
    pipelineId: number,
    candidateIds: number[],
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    // let candidatesAccepted = [];

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingCandidateRepository = entityManager.getRepository(
        OpeningCandidateEntity,
      );
      const openingCandidateNoteRepository = entityManager.getRepository(
        OpeningCandidateNoteEntity,
      );

      for (const candidateId of candidateIds) {
        const candidate = await openingCandidateRepository.findOne({
          where: { id: candidateId },
          relations: {
            talent: {
              user: true,
            },
          },
        });

        if (!candidate) {
          throw new NotFoundException('Candidate not found.');
        }

        await openingCandidateRepository.update(
          {
            id: candidate.id,
          },
          {
            status: 'accepted',
          },
        );
        await openingCandidateNoteRepository.save({
          candidate,
          type: 'log',
          data: {
            status: 'confirmed',
            message: "Candidate's application has been accepted.",
          },
          owner: session.user,
        });

        // candidatesAccepted.push(candidate);
      }
    });

    // TODO: Send email notification to accepted candidates, but only to candidates that are self applied.
  }

  async rejectCandidatesPipeline(
    session: TokenEntity,
    pipelineId: number,
    candidateIds: number[],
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingCandidateRepository = entityManager.getRepository(
        OpeningCandidateEntity,
      );
      const openingCandidateNoteRepository = entityManager.getRepository(
        OpeningCandidateNoteEntity,
      );

      for (const candidateId of candidateIds) {
        const candidate = await openingCandidateRepository.findOne({
          where: { id: candidateId },
          relations: {
            talent: {
              user: true,
            },
          },
        });

        if (!candidate) {
          throw new NotFoundException('Candidate not found.');
        }

        await openingCandidateRepository.update(
          {
            id: candidate.id,
          },
          {
            status: 'rejected',
          },
        );
        await openingCandidateNoteRepository.save({
          candidate,
          type: 'log',
          data: {
            status: 'dismissed',
            message: "Candidate's application has been rejected.",
          },
          owner: session.user,
        });
      }
    });

    // TODO: Send email notification to rejected candidates, but only to candidates that are self applied.
  }

  async updateCandidateStatus(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    status: string,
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where: { id: candidateId },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingCandidateRepository = entityManager.getRepository(
        OpeningCandidateEntity,
      );
      const openingCandidateNoteRepository = entityManager.getRepository(
        OpeningCandidateNoteEntity,
      );

      const mapLogStatuses = {
        candidate: 'pending',
        accepted: 'confirmed',
        screening: 'reviewed',
        shortlisted: 'shortlisted',
      };

      const mapStatusesMessage = {
        candidate: 'Removed back to candidate list.',
        accepted: 'Moved to accepted status.',
        screening: 'Moved to review status.',
        shortlisted: 'Moved to shortlisted status.',
      };

      if (candidate) {
        await openingCandidateRepository.update(
          {
            id: candidate.id,
          },
          {
            status,
          },
        );
        await openingCandidateNoteRepository.save({
          candidate,
          type: 'log',
          data: {
            status: mapLogStatuses[status],
            message: mapStatusesMessage[status],
          },
          owner: session.user,
        });
      }
    });
  }

  async updateCandidateLabels(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    _labels: AgencyLabelEntity[],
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where: { id: candidateId },
      relations: { labels: true },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const agencyLabelRepository =
        entityManager.getRepository(AgencyLabelEntity);
      const openingCandidateRepository = entityManager.getRepository(
        OpeningCandidateEntity,
      );
      const labels: AgencyLabelEntity[] = _labels?.filter((l) => l.id) ?? [];

      let newLabels = _labels?.filter((l) => !l.id) ?? [];

      if (newLabels.length > 0) {
        newLabels = await agencyLabelRepository.save(
          newLabels.map((l) => ({
            name: l.name,
            agency: selectedAgency,
          })),
        );
        labels.push(...newLabels);
      }

      if (labels.length > 0) {
        candidate.labels = labels;
        await openingCandidateRepository.save(candidate);
      }
    });
  }

  async updateCandidateGroups(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    _groups: AgencyTalentGroupEntity[],
  ) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;

    if (!selectedAgency) {
      throw new ForbiddenException('You must select an agency.');
    }

    if ((selectedAgency as any).member.role !== 'owner') {
      throw new ForbiddenException('You do not have permission.');
    }

    const selectedCompany = recruiter.company;

    if (!selectedCompany) {
      throw new ForbiddenException('You must select a company.');
    }

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where: { id: candidateId },
      relations: { talent: true },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const agencyTalentGroupRepository = entityManager.getRepository(
        AgencyTalentGroupEntity,
      );
      const agencyTalentRepository =
        entityManager.getRepository(AgencyTalentEntity);

      const talent = candidate.talent;

      const existingGroups = await agencyTalentGroupRepository.find({
        where: {
          agency: { id: selectedAgency.id },
          talents: { talent: { id: talent.id } },
        },
      });

      const existingGroupIds = existingGroups.map((g) => g.id);

      // filter groups to be removed
      const groupsToRemove = existingGroups.filter(
        (g) =>
          !_groups
            .filter((g) => !!g.id)
            .map((g) => g.id)
            .includes(g.id),
      );

      if (groupsToRemove.length > 0) {
        for (const group of groupsToRemove) {
          await agencyTalentRepository.delete({
            group: { id: group.id },
            talent: { id: talent.id },
          });
        }
      }

      // filter groups to be added
      const groupsToAdd = _groups
        .filter((g) => !!g.id)
        .filter((g) => !existingGroupIds.includes(g.id));

      if (groupsToAdd.length > 0) {
        for (const group of groupsToAdd) {
          const groupEntity = await agencyTalentGroupRepository.findOne({
            where: { id: group.id },
          });

          if (groupEntity) {
            await agencyTalentRepository.save({
              group: groupEntity,
              talent,
            });
          }
        }
      }

      const groupsToCreate = _groups.filter((g) => !g.id);

      if (groupsToCreate.length > 0) {
        for (const group of groupsToCreate) {
          const newGroup = await agencyTalentGroupRepository.save({
            name: group.name,
            agency: selectedAgency,
          });

          await agencyTalentRepository.save({
            group: newGroup,
            talent,
          });
        }
      }
    });
  }

  async addCandidateNote(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    data: { note: string; send_email: boolean },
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where: { id: candidateId },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    const note = await this.openingCandidateNoteRepository.save({
      candidate,
      data: {
        message: data.note,
      },
      owner: { id: session.user.id },
    });

    // TODO: Send email notification to candidate if send_email is true.

    return { note: note.id };
  }

  async uploadCandidateNoteFile(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    noteId: number,
    file: any,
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

    const note = await this.openingCandidateNoteRepository.findOne({
      where: {
        id: noteId,
        candidate: {
          id: candidateId,
          pipeline: {
            id: pipelineId,
            opening: {
              company: { id: selectedCompany.id },
              agency: { id: selectedAgency.id },
            },
          },
        },
      },
    });

    if (!note) {
      throw new NotFoundException('Note not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const openingCandidateNoteFileRepository = entityManager.getRepository(
        OpeningCandidateNoteFileEntity,
      );

      try {
        const fileLocation = await this.s3UploaderService.uploadFile(file);

        await openingCandidateNoteFileRepository.save({
          name: file.originalname,
          location: fileLocation,
          note,
        });
      } catch (err) {
        console.error(err);
      }
    });
  }

  async addCandidateSchedule(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    data: {
      type: string;
      start_date: string;
      end_date: string;
      assessment_id?: number;
    },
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
      relations: { opening: true },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where: { id: candidateId },
      relations: { schedules: true, talent: { user: true, profile: true } },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    const hasPendingSchedule = candidate.schedules.find(
      (s) => s.status === 'pending',
    );

    if (hasPendingSchedule) {
      throw new ForbiddenException(
        `Candidate already has a pending ${hasPendingSchedule.type} schedule.`,
      );
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterCalendarRepository = entityManager.getRepository(
        RecruiterCalendarEntity,
      );
      const openingCandidateScheduleRepository = entityManager.getRepository(
        OpeningCandidateScheduleEntity,
      );
      const openingCandidateNoteRepository = entityManager.getRepository(
        OpeningCandidateNoteEntity,
      );
      const assessmentRepository =
        entityManager.getRepository(AssessmentEntity);

      const openingCandidateAssessmentRepository = entityManager.getRepository(
        OpeningCandidateAssessmentEntity,
      );

      const schedule = await openingCandidateScheduleRepository.save({
        candidate,
        owner: session.user,
        type: data.type,
        start_date: new Date(data.start_date),
        end_date: new Date(data.end_date),
      });

      await openingCandidateNoteRepository.save({
        candidate,
        type: 'log',
        data: {
          status: data.type,
          message: `New schedule has been added to the candidate: ${data.type}.`,
        },
        owner: session.user,
      });

      let assessment: AssessmentEntity;
      if (data.type === 'assessment') {
        if (!data.assessment_id) {
          throw new ForbiddenException(
            'Assessment ID is required for assessment type.',
          );
        }

        assessment = await assessmentRepository.findOne({
          where: { id: data.assessment_id },
        });

        if (!assessment) {
          throw new NotFoundException('Assessment not found.');
        }

        await openingCandidateAssessmentRepository.save({
          schedule,
          assessment,
        });

        // TODO: move github repo creation to queue
        let repository = await this.githubService.getUserRepo(
          candidate.id,
          assessment.uid,
        );

        if (!repository) {
          repository = await this.githubService.createUserRepo(
            candidate.id,
            assessment.uid,
          );

          if (!session.user.github_username) {
            throw new ForbiddenException(
              'Recruiter must have a GitHub username set when creating candidate assessment repositories.',
            );
          }

          await this.githubService.addCollaborator(
            session.user.github_username,
            repository.name,
          );

          if (candidate.talent.user.github_username)
            await this.githubService.addCollaborator(
              candidate.talent.user.github_username,
              repository.name,
            );
        } else {
          await this.githubService.unarchiveUserRepo(
            candidate.id,
            assessment.uid,
          );

          if (candidate.talent.user.github_username)
            await this.githubService.addCollaborator(
              candidate.talent.user.github_username,
              repository.name,
            );
        }
      }

      // TODO: move calendar event creation to queue
      let recruiterCalendar = await recruiterCalendarRepository.findOne({
        where: { recruiter: { id: recruiter.id } },
      });

      if (!recruiterCalendar) {
        const calendar = await this.googleService.createCalendar({
          tokens: session,
          name: `${recruiter.profile.name}'s Recruitment Calendar`,
        });

        const calendarId = calendar.data.id;

        recruiterCalendar = await recruiterCalendarRepository.save({
          recruiter,
          calendarId,
        });
      }

      const calendarEvent = await this.googleService.createCalendarEvent({
        tokens: session,
        calendarId: recruiterCalendar.calendarId,
        event: {
          summary:
            data.type === 'interview'
              ? `Video Call interview with ${candidate.talent.profile.name}`
              : data.type === 'assessment'
                ? `Assessment's deadline for ${candidate.talent.profile.name}`
                : `${data.type.charAt(0).toUpperCase() + data.type.slice(1)} with ${candidate.talent.profile.name}`,
          description:
            data.type === 'interview'
              ? `Video Call scheduled for candidate ${candidate.talent.profile.name}.`
              : data.type === 'assessment'
                ? `${assessment.title}'s deadline for candidate ${candidate.talent.profile.name}.
                
Please ensure to complete the assessment before ${new Date(
                    data.end_date,
                  ).toLocaleString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}.
                
Assessment URL: ${process.env.APP_FRONTEND_URI}/assessments/scheduled/${assessment.title.replace(/[^a-zA-Z]/g, '-').toLowerCase()}?schedule=${schedule.id}&candidate=${candidate.id}
                `
                : '',
          startDate: new Date(data.start_date),
          endDate: new Date(data.end_date),
          timeZone: activePipeline.opening.timezone,
          attendees: [
            {
              email: session.user.email,
              displayName: recruiter.profile.name,
            },
            {
              email: candidate.talent.user.email,
              displayName: candidate.talent.profile.name,
            },
          ],
          withConference: data.type === 'interview',
        },
      });

      await openingCandidateScheduleRepository.update(
        { id: schedule.id },
        {
          googleCalendarEventId: calendarEvent.data.id,
          googleConferenceLink:
            calendarEvent.data.conferenceData?.entryPoints?.find(
              (entryPoint) => entryPoint.entryPointType === 'video',
            )?.uri,
        },
      );
    });
  }

  async cancelCandidateSchedule(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    scheduleId: number,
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where: { id: candidateId },
      relations: { talent: { user: true } },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    const schedule = await this.openingCandidateScheduleRepository.findOne({
      where: {
        id: scheduleId,
        candidate: { id: candidate.id },
      },
      relations: {
        assessment: {
          assessment: true,
        },
      },
    });

    if (!schedule) {
      throw new NotFoundException('Schedule not found.');
    }

    await this.entityTransactionService.transaction(async (entityManager) => {
      const recruiterCalendarRepository = entityManager.getRepository(
        RecruiterCalendarEntity,
      );
      const openingCandidateScheduleRepository = entityManager.getRepository(
        OpeningCandidateScheduleEntity,
      );

      await openingCandidateScheduleRepository.update(
        { id: schedule.id },
        { status: 'canceled' },
      );

      if (schedule.type === 'assessment') {
        const openingCandidateAssessmentRepository =
          entityManager.getRepository(OpeningCandidateAssessmentEntity);

        await openingCandidateAssessmentRepository.delete({
          schedule: { id: schedule.id },
        });
      }

      const recruiterCalendar = await recruiterCalendarRepository.findOne({
        where: { recruiter: { id: recruiter.id } },
      });

      if (!recruiterCalendar) {
        throw new NotFoundException('Recruiter calendar not found.');
      }

      // TODO: move github repo archive to queue
      if (schedule.type === 'assessment' && schedule.assessment?.assessment) {
        await this.githubService.archiveUserRepo(
          candidate.id,
          schedule.assessment.assessment.uid,
        );

        if (candidate.talent.user.github_username) {
          await this.githubService.removeCollaborator(
            candidate.talent.user.github_username,
            schedule.assessment.assessment.uid,
          );
        }
      }

      // TODO: move calendar event cancellation to queue
      await this.googleService.cancelCalendarEvent({
        tokens: session,
        calendarId: recruiterCalendar.calendarId,
        eventId: schedule.googleCalendarEventId,
      });
    });
  }

  async finishCandidateSchedule(
    session: TokenEntity,
    pipelineId: number,
    candidateId: number,
    scheduleId: number,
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

    const activePipeline = await this.openingPipelineRepository.findOne({
      where: {
        id: pipelineId,
        opening: {
          company: { id: selectedCompany.id },
          agency: { id: selectedAgency.id },
        },
        finished_at: IsNull(),
      },
    });

    if (!activePipeline) {
      throw new ForbiddenException('No active pipeline found.');
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where: { id: candidateId },
      relations: { talent: { user: true } },
    });

    if (!candidate) {
      throw new NotFoundException('Candidate not found.');
    }

    const schedule = await this.openingCandidateScheduleRepository.findOne({
      where: {
        id: scheduleId,
        candidate: { id: candidate.id },
      },
      relations: {
        assessment: {
          assessment: true,
        },
      },
    });

    if (!schedule) {
      throw new NotFoundException('Schedule not found.');
    }

    await this.openingCandidateScheduleRepository.update(
      { id: schedule.id },
      { status: 'finished' },
    );

    // TODO: move github repo archive to queue
    if (schedule.type === 'assessment' && schedule.assessment?.assessment) {
      await this.githubService.archiveUserRepo(
        candidate.id,
        schedule.assessment.assessment.uid,
      );

      if (candidate.talent.user.github_username) {
        await this.githubService.removeCollaborator(
          candidate.talent.user.github_username,
          schedule.assessment.assessment.uid,
        );
      }

      // if (session.user.github_username) {
      //   await this.githubService.removeCollaborator(
      //     session.user.github_username,
      //     schedule.assessment.assessment.uid,
      //   );
      // }
    }
  }
}
