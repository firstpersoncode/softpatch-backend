import { CompanyEntity, CompanyRepository } from './company.entity';
import {
  CompanyInvitationEntity,
  CompanyInvitationRepository,
} from './company_invitation.entity';
import {
  CompanyMemberEntity,
  CompanyMemberRepository,
} from './company_member.entity.js';

export const companyEntities = [
  CompanyEntity,
  CompanyMemberEntity,
  CompanyInvitationEntity,
];

export const companyRepositories = [
  CompanyRepository,
  CompanyMemberRepository,
  CompanyInvitationRepository,
];
