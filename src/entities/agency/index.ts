import { AgencyEntity, AgencyRepository } from './agency.entity';
import {
  AgencyProfileEntity,
  AgencyProfileRepository,
} from './agency_profile.entity';
import { AgencyRoleEntity, AgencyRoleRepository } from './agency_role.entity';

export const agencyEntities = [
  AgencyEntity,
  AgencyProfileEntity,
  AgencyRoleEntity,
];

export const agencyRepositories = [
  AgencyRepository,
  AgencyProfileRepository,
  AgencyRoleRepository,
];
