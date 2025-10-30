import { TalentEntity, TalentRepository } from './talent.entity';
import {
  TalentExperienceEntity,
  TalentExperienceRepository,
} from './talent_experience.entity';
import {
  TalentJobPreferenceEntity,
  TalentJobPreferenceRepository,
} from './talent_job_preference.entity';
import {
  TalentProfileEntity,
  TalentProfileRepository,
} from './talent_profile.entity';
import {
  TalentProjectEntity,
  TalentProjectRepository,
} from './talent_project.entity';
import {
  TalentResumeEntity,
  TalentResumeRepository,
} from './talent_resume.entity';
import {
  TalentSkillEntity,
  TalentSkillRepository,
} from './talent_skill.entity';

export const talentEntities = [
  TalentEntity,
  TalentProfileEntity,
  TalentExperienceEntity,
  TalentProjectEntity,
  TalentSkillEntity,
  TalentJobPreferenceEntity,
  TalentResumeEntity,
];

export const talentRepositories = [
  TalentRepository,
  TalentProfileRepository,
  TalentExperienceRepository,
  TalentProjectRepository,
  TalentSkillRepository,
  TalentJobPreferenceRepository,
  TalentResumeRepository,
];
