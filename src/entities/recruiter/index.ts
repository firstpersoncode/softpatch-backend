import { RecruiterEntity, RecruiterRepository } from './recruiter.entity';

import {
  RecruiterProfileEntity,
  RecruiterProfileRepository,
} from './recruiter_profile.entity';
import {
  RecruiterScheduleEntity,
  RecruiterScheduleRepository,
} from './recruiter_schedule.entity';
import {
  RecruiterTalentEntity,
  RecruiterTalentRepository,
} from './recruiter_talent.entity';
import {
  RecruiterTalentGroupEntity,
  RecruiterTalentGroupRepository,
} from './recruiter_talent_group.entity';
import {
  RecruiterTalentGroupLabelEntity,
  RecruiterTalentGroupLabelRepository,
} from './recruiter_talent_group_label.entity';

export const recruiterEntities = [
  RecruiterEntity,
  RecruiterScheduleEntity,
  RecruiterProfileEntity,
  RecruiterTalentEntity,
  RecruiterTalentGroupEntity,
  RecruiterTalentGroupLabelEntity,
];

export const recruiterRepositories = [
  RecruiterRepository,
  RecruiterScheduleRepository,
  RecruiterProfileRepository,
  RecruiterTalentRepository,
  RecruiterTalentGroupRepository,
  RecruiterTalentGroupLabelRepository,
];
