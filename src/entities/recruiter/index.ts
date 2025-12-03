import { RecruiterEntity, RecruiterRepository } from './recruiter.entity';

import {
  RecruiterProfileEntity,
  RecruiterProfileRepository,
} from './recruiter_profile.entity';
import {
  RecruiterScheduleEntity,
  RecruiterScheduleRepository,
} from './recruiter_schedule.entity';

export const recruiterEntities = [
  RecruiterEntity,
  RecruiterScheduleEntity,
  RecruiterProfileEntity,
];

export const recruiterRepositories = [
  RecruiterRepository,
  RecruiterScheduleRepository,
  RecruiterProfileRepository,
];
