import {
  OrganizationEntity,
  OrganizationRepository,
} from './organization.entity';
import {
  OrganizationTestEntity,
  OrganizationTestRepository,
} from './organization_test.entity';
import {
  OrganizationTestFileEntity,
  OrganizationTestFileRepository,
} from './organization_test-file.entity';
import {
  OrganizationDeveloperProfileEntity,
  OrganizationDeveloperProfileRepository,
} from './organization_developer_profile.entity';
import {
  OrganizationDeveloperSkillEntity,
  OrganizationDeveloperSkillRepository,
} from './organization_developer_skill.entity';

export const organizationEntities = [
  OrganizationEntity,
  OrganizationTestEntity,
  OrganizationTestFileEntity,
  OrganizationDeveloperProfileEntity,
  OrganizationDeveloperSkillEntity,
];

export const organizationRepositories = [
  OrganizationRepository,
  OrganizationTestRepository,
  OrganizationTestFileRepository,
  OrganizationDeveloperProfileRepository,
  OrganizationDeveloperSkillRepository,
];
