import { AgencyEntity, AgencyRepository } from './agency.entity';
import {
  AgencyInvitationEntity,
  AgencyInvitationRepository,
} from './agency_invitation.entity';
import {
  AgencyLabelEntity,
  AgencyLabelRepository,
} from './agency_label.entity';
import {
  AgencyMemberEntity,
  AgencyMemberRepository,
} from './agency_member.entity';
import {
  AgencyProfileEntity,
  AgencyProfileRepository,
} from './agency_profile.entity';
import {
  AgencyTalentEntity,
  AgencyTalentRepository,
} from './agency_talent.entity';
import {
  AgencyTalentGroupEntity,
  AgencyTalentGroupRepository,
} from './agency_talent_group.entity';

export const agencyEntities = [
  AgencyEntity,
  AgencyProfileEntity,
  AgencyMemberEntity,
  AgencyInvitationEntity,
  AgencyTalentEntity,
  AgencyTalentGroupEntity,
  AgencyLabelEntity,
];

export const agencyRepositories = [
  AgencyRepository,
  AgencyProfileRepository,
  AgencyMemberRepository,
  AgencyInvitationRepository,
  AgencyTalentRepository,
  AgencyTalentGroupRepository,
  AgencyLabelRepository,
];
