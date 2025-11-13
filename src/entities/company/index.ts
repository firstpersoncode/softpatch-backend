import { CompanyEntity, CompanyRepository } from './company.entity';
import {
  CompanyInvitationEntity,
  CompanyInvitationRepository,
} from './company_invitation.entity';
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
  CompanyInvitationEntity,
];

export const companyRepositories = [
  CompanyRepository,
  CompanyMemberRepository,
  CompanyTalentGroupRepository,
  CompanyTalentRepository,
  CompanyInvitationRepository,
];
