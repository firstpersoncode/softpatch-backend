import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AssessmentRepository } from 'src/entities/assessment/assessment.entity';
import { OpeningCandidateRepository } from 'src/entities/opening/opening_candidate.entity';
import { OpeningCandidateScheduleRepository } from 'src/entities/opening/opening_candidate_schedule.entity';
import { TokenEntity } from 'src/entities/token.entity';
import { GithubService } from 'src/services/github.service';
import { In } from 'typeorm';

@Injectable()
export class AssessmentService {
  constructor(
    private readonly assessmentRepository: AssessmentRepository,
    private readonly openingCandidateRepository: OpeningCandidateRepository,
    private readonly openingScheduleRepository: OpeningCandidateScheduleRepository,
    private readonly githubService: GithubService,
  ) {}

  async getScheduledAssessment(
    session: TokenEntity,
    scheduleId: number,
    candidateId: number,
  ) {
    const schedule = await this.openingScheduleRepository.findOne({
      where: {
        id: scheduleId,
        candidate: { id: candidateId },
        status: In(['pending', 'confirmed']),
        assessment: { assessment: { type: 'agency-assessment' } },
      },
      relations: {
        owner: {
          recruiter: {
            profile: true,
          },
        },
        assessment: {
          assessment: {
            files: true,
            frameworks: true,
            agency: {
              profile: true,
            },
          },
        },
      },
    });

    if (!schedule) {
      throw new UnauthorizedException('Schedule not found or access denied');
    }

    const assessment = schedule.assessment.assessment;

    if (!assessment) {
      throw new UnauthorizedException('Assessment not found or access denied');
    }

    let where: any;

    if (session.user.entity_role === 'talent') {
      where = { id: candidateId, talent: { user: { id: session.user.id } } };
    } else if (session.user.entity_role === 'recruiter') {
      where = {
        id: candidateId,
        pipeline: {
          opening: {
            agency: {
              members: { recruiter: { user: { id: session.user.id } } },
            },
          },
        },
      };
    }

    const candidate = await this.openingCandidateRepository.findOne({
      where,
      relations: {
        talent: {
          user: true,
          profile: true,
        },
        pipeline: {
          opening: {
            company: {
              profile: true,
            },
          },
        },
      },
    });

    if (!candidate) {
      throw new UnauthorizedException('Candidate not found or access denied');
    }

    let repository;
    if (candidate.talent.user.github_username) {
      repository = await this.githubService.getUserRepo(
        candidate.talent.user.github_username,
        assessment.uid,
      );

      if (!repository) {
        repository = await this.githubService.createUserRepo(
          candidate.talent.user.github_username,
          assessment.uid,
        );
      }
    }

    return {
      ...assessment,
      candidate: {
        ...candidate,
        talent: {
          ...candidate.talent,
          user: {
            ...candidate.talent.user,
            password: undefined,
          },
        },
      },
      schedule: {
        ...schedule,
        assessment: undefined,
        owner: {
          ...schedule.owner,
          password: undefined,
        },
      },
      repository,
    };
  }
}
