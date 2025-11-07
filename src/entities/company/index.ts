import { CompanyEntity, CompanyRepository } from './company.entity';
import {
  CompanyMemberEntity,
  CompanyMemberRepository,
} from './company_member.entity.js';
import {
  CompanyTalentEntity,
  CompanyTalentRepository,
} from './company_talent.entity';
import {
  CompanyTalentGroupEntity,
  CompanyTalentGroupRepository,
} from './company_talent_group.entity';

export const companyEntities = [
  CompanyEntity,
  CompanyMemberEntity,
  CompanyTalentGroupEntity,
  CompanyTalentEntity,
];

export const companyRepositories = [
  CompanyRepository,
  CompanyMemberRepository,
  CompanyTalentGroupRepository,
  CompanyTalentRepository,
];
