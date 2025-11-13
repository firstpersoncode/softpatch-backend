import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { RecruiterService } from '../recruiter.service';
import {
  CompanyEntity,
  CompanyRepository,
} from 'src/entities/company/company.entity';
import {
  CompanyMemberEntity,
  CompanyMemberRepository,
} from 'src/entities/company/company_member.entity';
import {
  CompanyInvitationEntity,
  CompanyInvitationRepository,
} from 'src/entities/company/company_invitation.entity';
import { ResendService } from 'src/services/resend.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { JWTService } from 'src/services/jwt.service';
import { RecruiterEntity } from 'src/entities/recruiter/recruiter.entity';

export class CompanyDto {
  id?: number;
  name: string;
  website?: string;
  email: string;
  address?: string;
  country?: string;
}

@Injectable()
export class RecruiterCompanyService {
  constructor(
    private readonly recruiterService: RecruiterService,
    private readonly userRepository: UserRepository,
    private readonly companyRepository: CompanyRepository,
    private readonly companyMemberRepository: CompanyMemberRepository,
    private readonly companyInvitationRepository: CompanyInvitationRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly resendService: ResendService,
    private readonly jwtService: JWTService,
    private readonly tokenRepository: TokenRepository,
  ) {}

  async getCompanies(session: TokenEntity) {
    const recruiter = await this.recruiterService.getEntity(session);

    const companyMembers = await this.companyMemberRepository.find({
      where: { recruiter: { id: recruiter.id } },
      relations: { company: true },
    });

    return companyMembers.map((member) => member.company);
  }

  async createCompany(session: TokenEntity, companyData: CompanyDto) {
    const recruiter = await this.recruiterService.getEntity(session);

    await this.entityTransactionService.transaction(async (entityManager) => {
      const companyRepository = entityManager.getRepository(CompanyEntity);
      const companyMemberRepository =
        entityManager.getRepository(CompanyMemberEntity);

      await this.saveData(
        {
          recruiter,
          company: companyData,
        },
        companyRepository,
        companyMemberRepository,
      );
    });
  }

  async saveData(
    data: {
      recruiter: RecruiterEntity;
      company: CompanyDto;
    },
    repository: any,
    memberRepository: any,
  ) {
    const { recruiter, company } = data;

    const savedCompany = await repository.save({
      ...(company.id ? { id: company.id } : {}),
      name: company.name,
      website: company.website,
      email: company.email,
      address: company.address,
      country: company.country,
    });

    if (!company.id) {
      await memberRepository.save({
        recruiter,
        company: savedCompany,
        role: 'owner',
      });
    }
  }

  async updateCompany(session: TokenEntity, companyData: CompanyDto) {
    const recruiter = await this.recruiterService.getEntity(session);
    const selectedCompany = recruiter.company;
    if (!selectedCompany) {
      throw new NotFoundException('No company selected.');
    }

    const isOwner = await this.companyMemberRepository.findOne({
      where: {
        recruiter: { id: recruiter.id },
        company: { id: selectedCompany.id },
        role: 'owner',
      },
    });

    if (!isOwner) {
      throw new ForbiddenException(
        'You do not have permission to update this company.',
      );
    }

    await this.companyRepository.update(
      { id: selectedCompany.id },
      companyData,
    );
  }

  async deleteCompany(session: TokenEntity, companyId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const isOwner = await this.companyMemberRepository.findOne({
      where: {
        recruiter: { id: recruiter.id },
        company: { id: companyId },
        role: 'owner',
      },
    });

    if (!isOwner) {
      throw new ForbiddenException(
        'You do not have permission to delete this company.',
      );
    }

    await this.companyRepository.delete({ id: companyId });
  }

  async selectCompany(session: TokenEntity, companyId: number) {
    const recruiter = await this.recruiterService.getEntity(session);

    const isMember = await this.companyMemberRepository.findOne({
      where: {
        recruiter: { id: recruiter.id },
        company: { id: companyId },
      },
    });

    if (!isMember) {
      throw new ForbiddenException(
        'You do not have permission to select this company.',
      );
    }

    const selectedCompany = await this.companyRepository.findOne({
      where: { id: companyId },
    });

    if (!selectedCompany) {
      throw new NotFoundException('Company not found.');
    }

    await this.tokenRepository.update(
      { id: session.id },
      { value: String(selectedCompany.id) },
    );
  }

  async inviteMember(
    session: TokenEntity,
    recipient: { role: string; email: string },
  ): Promise<void> {
    if (!recipient || !recipient.email) {
      throw new ForbiddenException('No recipient provided.');
    }

    const recruiter = await this.recruiterService.getEntity(session);
    const selectedCompany = recruiter.company;
    if (!selectedCompany) {
      throw new NotFoundException('No company selected.');
    }

    const user = session.user;

    const isOwner = await this.companyMemberRepository.findOne({
      where: [
        {
          recruiter: { id: recruiter.id },
          company: { id: selectedCompany.id },
          role: 'owner',
        },
        {
          recruiter: { id: recruiter.id },
          company: { id: selectedCompany.id },
          role: 'manager',
        },
      ],
    });

    if (!isOwner) {
      throw new ForbiddenException(
        'You do not have permission to invite members to this company.',
      );
    }

    const recipientUser = await this.userRepository.findOne({
      where: { email: recipient.email, active: true },
    });

    if (!recipientUser) {
      throw new NotFoundException('Recipient user not found.');
    }

    const existingMember = await this.companyMemberRepository.findOne({
      where: {
        company: { id: selectedCompany.id },
        recruiter: { user: { id: recipientUser.id } },
      },
    });

    if (existingMember) {
      throw new ForbiddenException('User is already a member of this company.');
    }

    let invitation = await this.companyInvitationRepository.findOne({
      where: {
        company: { id: selectedCompany.id },
        recipient: { id: recipientUser.id },
      },
    });

    let token;
    await this.entityTransactionService.transaction(async (entityManager) => {
      const companyInvitationRepository = entityManager.getRepository(
        CompanyInvitationEntity,
      );
      const tokenRepository = entityManager.getRepository(TokenEntity);
      if (invitation) {
        await companyInvitationRepository.update(
          {
            id: invitation.id,
          },
          {
            sender: user,
            company: selectedCompany,
            role: recipient.role,
          },
        );
      } else {
        invitation = await companyInvitationRepository.save({
          sender: user,
          recipient: recipientUser,
          company: selectedCompany,
          role: recipient.role,
        });
      }

      const now = new Date();
      const maxAge = 60 * 60 * 24 * 7; // 7 days

      // in case there are any existing session tokens, delete them
      await tokenRepository.delete({
        user: { id: recipientUser.id },
        key: 'company-invitation',
        value: String(invitation.id),
      });

      const _token = await tokenRepository.save({
        user: recipientUser,
        key: 'company-invitation',
        value: String(invitation.id),
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: recipientUser.entity_role,
          },
        },
        maxAge,
      );
    });

    const emailTemplate = {
      subject: `You are invited to be part of ${selectedCompany.name}`,
      to: recipientUser.email,
      html: {
        header: `You are invited to be a ${recipient.role} of ${selectedCompany.name}!`,
        body: `
        <p style="text-align:center;">Accept the invitation by clicking the button below:</p>
        <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_URI}/recruiter/invitation?token=${token}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Accept Invitation</button></a></div>
        `,
        banner: 'invitation.png',
      },
    };

    try {
      await this.resendService.send(emailTemplate);
    } catch (err) {
      console.error(err.message);
    }
  }
}
