import { AgencyEntity, AgencyRepository } from './agency.entity';
import { AgencyJobEntity } from './agency_job.entity';
import {
  AgencyProfileEntity,
  AgencyProfileRepository,
} from './agency_profile.entity';
import {
  AgencyTestFileEntity,
  AgencyTestFileRepository,
} from './agency_test-file.entity';
import { AgencyTestEntity, AgencyTestRepository } from './agency_test.entity';
import { AgencyTrainingEntity } from './agency_training.entity';

export const agencyEntities = [
  AgencyEntity,
  AgencyProfileEntity,
  AgencyJobEntity,
  AgencyTestEntity,
  AgencyTestFileEntity,
  AgencyTrainingEntity,
];

export const agencyRepositories = [
  AgencyRepository,
  AgencyProfileRepository,
  AgencyTestRepository,
  AgencyTestFileRepository,
];
