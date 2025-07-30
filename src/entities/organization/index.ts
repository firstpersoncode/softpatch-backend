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

export const organizationEntities = [
  OrganizationEntity,
  OrganizationTestEntity,
  OrganizationTestFileEntity,
];

export const organizationRepositories = [
  OrganizationRepository,
  OrganizationTestRepository,
  OrganizationTestFileRepository,
];
