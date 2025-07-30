import { DeveloperEntity, DeveloperRepository } from './developer.entity';
import {
  DeveloperCertificationEntity,
  DeveloperCertificationRepository,
} from './developer_certification.entity';
import {
  DeveloperEducationEntity,
  DeveloperEducationRepository,
} from './developer_education.entity';
import {
  DeveloperExperienceEntity,
  DeveloperExperienceRepository,
} from './developer_experience.entity';
import {
  DeveloperProfileEntity,
  DeveloperProfileRepository,
} from './developer_profile.entity';
import {
  DeveloperProjectEntity,
  DeveloperProjectRepository,
} from './developer_project.entity';
import {
  DeveloperSkillHistoryEntity,
  DeveloperSkillHistoryRepository,
} from './developer_skill-history.entity';
import {
  DeveloperSkillEntity,
  DeveloperSkillRepository,
} from './developer_skill.entity';
import {
  DeveloperSettingEntity,
  DeveloperSettingRepository,
} from './developer_setting.entity';
import {
  DeveloperEmploymentEntity,
  DeveloperEmploymentRepository,
} from './developer_employment.entity';

export const developerEntities = [
  DeveloperEntity,
  DeveloperProfileEntity,
  DeveloperEducationEntity,
  DeveloperCertificationEntity,
  DeveloperExperienceEntity,
  DeveloperProjectEntity,
  DeveloperSkillEntity,
  DeveloperSkillHistoryEntity,
  DeveloperSettingEntity,
  DeveloperEmploymentEntity,
];

export const developerRepositories = [
  DeveloperRepository,
  DeveloperProfileRepository,
  DeveloperEducationRepository,
  DeveloperCertificationRepository,
  DeveloperExperienceRepository,
  DeveloperProjectRepository,
  DeveloperSkillRepository,
  DeveloperSkillHistoryRepository,
  DeveloperSettingRepository,
  DeveloperEmploymentRepository,
];
