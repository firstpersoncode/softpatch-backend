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
import {
  CompanyTalentGroupLabelEntity,
  CompanyTalentGroupLabelRepository,
} from './company_talent_group_label.entity';

export const companyEntities = [
  CompanyEntity,
  CompanyMemberEntity,
  CompanyTalentGroupEntity,
  CompanyTalentGroupLabelEntity,
  CompanyTalentEntity,
  CompanyInvitationEntity,
];

export const companyRepositories = [
  CompanyRepository,
  CompanyMemberRepository,
  CompanyTalentGroupRepository,
  CompanyTalentGroupLabelRepository,
  CompanyTalentRepository,
  CompanyInvitationRepository,
];
