import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RecruiterService } from '../recruiter.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { AgencyMemberRepository } from 'src/entities/agency/agency_member.entity';
import { AgencyRepository } from 'src/entities/agency/agency.entity';
import { AgencyLabelRepository } from 'src/entities/agency/agency_label.entity';
import { AgencyProfileRepository } from 'src/entities/agency/agency_profile.entity';
import { recruiterAgencyCacheKey, tokenCacheKey } from 'src/utils/cacheKeys';
import { CacheService } from 'src/services/cache.service';

export class AgencyDto {
  id?: number;
  name: string;
  website?: string;
  email: string;
  address?: string;
  country?: string;
}

@Injectable()
export class RecruiterAgencyService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly agencyRepository: AgencyRepository,
    private readonly agencyProfileRepository: AgencyProfileRepository,
    private readonly agencyMemberRepository: AgencyMemberRepository,
    private readonly agencyLabelRepository: AgencyLabelRepository,
    private readonly tokenRepository: TokenRepository,
    private readonly cacheService: CacheService,
  ) {}

  async getAgencies(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const agencyMembers = await this.agencyMemberRepository.find({
      where: { recruiter: { id: recruiter.id } },
      relations: { agency: { profile: true } },
    });

    return agencyMembers.map((member) => member.agency);
  }

  async updateAgency(session: TokenEntity, agencyData: AgencyDto) {
    const recruiter = await this.recruiterService.getEntity(session);
    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const isOwner = (selectedAgency as any).member.role === 'owner';

    if (!isOwner) {
      throw new ForbiddenException(
        'You do not have permission to update this agency.',
      );
    }

    if (!selectedAgency.profile) {
      await this.agencyProfileRepository.save({
        agency: selectedAgency,
        name: agencyData.name,
        website: agencyData.website,
        email: agencyData.email,
        address: agencyData.address,
        country: agencyData.country,
      });
    } else {
      await this.agencyProfileRepository.update(
        { id: selectedAgency.profile.id },
        {
          name: agencyData.name,
          website: agencyData.website,
          email: agencyData.email,
          address: agencyData.address,
          country: agencyData.country,
        },
      );
    }

    const cacheKey = recruiterAgencyCacheKey(recruiter.id);
    this.cacheService.invalidate(cacheKey);
  }

  async selectAgency(session: TokenEntity, agencyId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const isMember = await this.agencyMemberRepository.findOne({
      where: {
        recruiter: { id: recruiter.id },
        agency: { id: agencyId },
      },
    });

    if (!isMember) {
      throw new ForbiddenException(
        'You do not have permission to select this company.',
      );
    }

    const selectedAgency = await this.agencyRepository.findOne({
      where: { id: agencyId },
    });

    if (!selectedAgency) {
      throw new NotFoundException('Agency not found.');
    }

    const tokenState: any = {};
    tokenState.agencyId = selectedAgency.id;
    tokenState.companyId = null;

    await this.tokenRepository.update(
      { id: session.id },
      { state: tokenState },
    );

    const cacheKey = tokenCacheKey(session.id);
    this.cacheService.invalidate(cacheKey);
  }

  async getAgencyLabels(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const selectedAgency = recruiter.agency;
    if (!selectedAgency) return [];

    const labels = await this.agencyLabelRepository.find({
      where: { agency: { id: selectedAgency.id } },
    });

    return labels;
  }

  async saveGithub(
    session: TokenEntity,
    githubDto: {
      github_org_slug: string;
      github_access_token: string;
    },
  ) {
    const recruiter = await this.recruiterService.getEntity(session);
    const selectedAgency = recruiter.agency;
    if (!selectedAgency) {
      throw new NotFoundException('No agency selected.');
    }

    const isOwner = (selectedAgency as any).member.role === 'owner';

    if (!isOwner) {
      throw new ForbiddenException(
        'You do not have permission to update this agency.',
      );
    }

    await this.agencyRepository.update(
      { id: selectedAgency.id },
      {
        github_org_slug: githubDto.github_org_slug,
        github_access_token: githubDto.github_access_token,
      },
    );

    const cacheKey = recruiterAgencyCacheKey(recruiter.id);
    this.cacheService.invalidate(cacheKey);
  }

  // async inviteMember(
  //   session: TokenEntity,
  //   recipient: { role: string; email: string },
  // ): Promise<void> {
  //   if (!recipient || !recipient.email) {
  //     throw new ForbiddenException('No recipient provided.');
  //   }

  //   const recruiter = await this.recruiterService.getEntity(session);
  //   const selectedAgency = recruiter.agency;
  //   if (!selectedAgency) {
  //     throw new NotFoundException('No agency selected.');
  //   }

  //   const user = session.user;

  //   const isOwner = (selectedAgency as any).member.role === 'owner';

  //   if (!isOwner) {
  //     throw new ForbiddenException(
  //       'You do not have permission to invite members to this agency.',
  //     );
  //   }

  //   const recipientUser = await this.userRepository.findOne({
  //     where: { email: recipient.email, active: true },
  //   });

  //   if (!recipientUser) {
  //     throw new NotFoundException('Recipient user not found.');
  //   }

  //   const existingMember = await this.agencyMemberRepository.findOne({
  //     where: {
  //       agency: { id: selectedAgency.id },
  //       recruiter: { user: { id: recipientUser.id } },
  //     },
  //   });

  //   if (existingMember) {
  //     throw new ForbiddenException('User is already a member of this company.');
  //   }

  //   let invitation = await this.agencyInvitationRepository.findOne({
  //     where: {
  //       agency: { id: selectedAgency.id },
  //       recipient: { id: recipientUser.id },
  //     },
  //   });

  //   let token;
  //   await this.entityTransactionService.transaction(async (entityManager) => {
  //     const agencyInvitationRepository = entityManager.getRepository(
  //       AgencyInvitationEntity,
  //     );
  //     const tokenRepository = entityManager.getRepository(TokenEntity);
  //     if (invitation) {
  //       await agencyInvitationRepository.update(
  //         {
  //           id: invitation.id,
  //         },
  //         {
  //           sender: user,
  //           role: recipient.role,
  //         },
  //       );
  //     } else {
  //       invitation = await agencyInvitationRepository.save({
  //         sender: user,
  //         recipient: recipientUser,
  //         agency: selectedAgency,
  //         role: recipient.role,
  //       });
  //     }

  //     const now = new Date();
  //     const maxAge = 60 * 60 * 24 * 7; // 7 days

  //     // in case there are any existing session tokens, delete them
  //     await tokenRepository.delete({
  //       user: { id: recipientUser.id },
  //       key: 'agency-invitation',
  //       value: String(invitation.id),
  //     });

  //     const _token = await tokenRepository.save({
  //       user: recipientUser,
  //       key: 'agency-invitation',
  //       value: String(invitation.id),
  //       created_at: now,
  //       expired_at: new Date(now.getTime() + maxAge * 1000),
  //     });

  //     token = this.jwtService.createToken(
  //       {
  //         payload: {
  //           sub: _token.id,
  //           role: recipientUser.entity_role,
  //         },
  //       },
  //       maxAge,
  //     );
  //   });

  //   // TODO: Move email sending to a queue worker
  //   const emailTemplate = {
  //     subject: `You are invited to be part of ${selectedAgency.name}`,
  //     to: recipientUser.email,
  //     html: {
  //       header: `You are invited to be a ${recipient.role} of ${selectedAgency.name}!`,
  //       body: `
  //       <p style="text-align:center;">Accept the invitation by clicking the button below:</p>
  //       <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_URI}/recruiter/invitation?token=${token}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Accept Invitation</button></a></div>
  //       `,
  //       banner: 'invitation.png',
  //     },
  //   };

  //   try {
  //     await this.resendService.send(emailTemplate);
  //   } catch (err) {
  //     console.error(err.message);
  //   }
  // }
}
