import { RecruiterEntity, RecruiterRepository } from './recruiter.entity';
import {
  RecruiterCalendarEntity,
  RecruiterCalendarRepository,
} from './recruiter_calendar.entity';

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
  RecruiterCalendarEntity,
];

export const recruiterRepositories = [
  RecruiterRepository,
  RecruiterScheduleRepository,
  RecruiterProfileRepository,
  RecruiterCalendarRepository,
];
