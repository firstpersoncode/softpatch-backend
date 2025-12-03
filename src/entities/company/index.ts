import { CompanyEntity, CompanyRepository } from './company.entity';
import {
  CompanyProfileEntity,
  CompanyProfileRepository,
} from './company_profile.entity';

export const companyEntities = [CompanyEntity, CompanyProfileEntity];

export const companyRepositories = [
  CompanyRepository,
  CompanyProfileRepository,
];
