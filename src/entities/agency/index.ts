import { AgencyEntity, AgencyRepository } from './agency.entity';
import {
  AgencyProfileEntity,
  AgencyProfileRepository,
} from './agency_profile.entity';
import {
  AgencyTestFileEntity,
  AgencyTestFileRepository,
} from './agency_test-file.entity';
import { AgencyTestEntity, AgencyTestRepository } from './agency_test.entity';

export const agencyEntities = [
  AgencyEntity,
  AgencyProfileEntity,
  AgencyTestEntity,
  AgencyTestFileEntity,
];

export const agencyRepositories = [
  AgencyRepository,
  AgencyProfileRepository,
  AgencyTestRepository,
  AgencyTestFileRepository,
];
