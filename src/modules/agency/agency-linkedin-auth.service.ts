import { Injectable, UnauthorizedException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
import { TokenDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';
import { SessionRepository } from 'src/entities/session.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AuthRepository } from 'src/entities/auth.entity';
import axios from 'axios';
import { AgencyProfileRepository } from 'src/entities/agency/agency_profile.entity';
import { AgencyRoleRepository } from 'src/entities/agency/agency_role.entity';

interface LinkedInUserInfo {
  sub: string;
  name: string;
  given_name: string;
  family_name: string;
  picture?: string;
  locale?: string;
  email?: string;
  email_verified?: boolean;
}

@Injectable()
export class AgencyLinkedInAuthService {
  private readonly linkedinClientId = process.env.LINKEDIN_CLIENT_ID;
  private readonly linkedinClientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  private readonly linkedinRedirectUri = `${process.env.APP_URI}/api/agency${process.env.LINKEDIN_REDIRECT_URI}`;
  private readonly frontendUrl = process.env.APP_FRONTEND_AGENCY_URI;

  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly agencyProfileRepository: AgencyProfileRepository,
    private readonly agencyRoleRepository: AgencyRoleRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
  ) {}

  async initiateLinkedInAuth(): Promise<{ redirectUrl: string }> {
    if (!this.linkedinClientId || !this.linkedinRedirectUri) {
      throw new UnauthorizedException('LinkedIn OAuth not configured');
    }

    const state = this.generateRandomState();
    const scope = 'openid profile email';

    const linkedinAuthUrl = new URL(
      'https://www.linkedin.com/oauth/v2/authorization',
    );
    linkedinAuthUrl.searchParams.append('response_type', 'code');
    linkedinAuthUrl.searchParams.append('client_id', this.linkedinClientId);
    linkedinAuthUrl.searchParams.append(
      'redirect_uri',
      this.linkedinRedirectUri,
    );
    linkedinAuthUrl.searchParams.append('scope', scope);
    linkedinAuthUrl.searchParams.append('state', state);

    return {
      redirectUrl: linkedinAuthUrl.toString(),
    };
  }

  async handleLinkedInCallback(code: string): Promise<{ redirectUrl: string }> {
    if (!code) {
      return {
        redirectUrl: `${this.frontendUrl}/signin/linkedin?error=access_denied`,
      };
    }

    try {
      const tokenResponse = await this.exchangeCodeForToken(code);

      const userInfo = await this.getLinkedInUserInfo(
        tokenResponse.access_token,
      );

      const email = userInfo.email;
      if (!email) {
        throw new UnauthorizedException(
          'Unable to retrieve email from LinkedIn',
        );
      }

      const authResult = await this.createOrSignInUser({
        ...userInfo,
        email,
      });

      const redirectUrl = `${this.frontendUrl}/signin/linkedin?token=${authResult.token}&maxAge=${authResult.maxAge}&isExistingUser=${authResult.isExistingUser}`;

      return {
        redirectUrl,
      };
    } catch (error) {
      throw new UnauthorizedException(
        `LinkedIn authentication failed: ${error.message}`,
      );
    }
  }

  async validateLinkedInSession(
    token: string,
    maxAge: number,
  ): Promise<{ token: string; maxAge: number }> {
    const decodedSession = this.jwtService.decodeToken<{ id: number }>(token);
    const session = decodedSession?.payload;
    if (!session) {
      throw new Error('Invalid session token');
    }

    const savedSession = await this.sessionRepository.findOne({
      where: {
        id: session.id,
        user: {
          active: true,
        },
      },
      relations: {
        user: true,
        auth: true,
      },
    });
    if (!savedSession) {
      throw new Error('Session not found or user is inactive');
    }

    const user = savedSession.user;
    if (!user) {
      await this.sessionRepository.delete({ id: savedSession.id });
      throw new Error('User not found for the session');
    }

    const role = user.entity_role;

    if (role !== 'agency') {
      throw new UnauthorizedException('Unauthorized role for LinkedIn session');
    }

    return { token, maxAge };
  }

  private async exchangeCodeForToken(code: string): Promise<any> {
    const tokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.linkedinClientId,
      client_secret: this.linkedinClientSecret,
      redirect_uri: this.linkedinRedirectUri,
    });

    const response = await axios.post(tokenUrl, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    return response.data;
  }

  private async getLinkedInUserInfo(
    accessToken: string,
  ): Promise<LinkedInUserInfo> {
    const response = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;
  }

  //   private async getLinkedInOIDCInfo(
  //     accessToken: string,
  //   ): Promise<LinkedInUserInfo> {
  //     const response = await axios.get('https://api.linkedin.com/v2/userinfo', {
  //       headers: {
  //         Authorization: `Bearer ${accessToken}`,
  //       },
  //     });

  //     return response.data;
  //   }

  //   private async getLinkedInProfile(
  //     accessToken: string,
  //   ): Promise<LinkedInUserInfo> {
  //     const response = await axios.get('https://api.linkedin.com/v2/me', {
  //       headers: {
  //         Authorization: `Bearer ${accessToken}`,
  //       },
  //     });

  //     return response.data;
  //   }

  private async createOrSignInUser(
    userInfo: LinkedInUserInfo & {
      email: string;
    },
  ): Promise<TokenDto & { isExistingUser: boolean }> {
    const now = new Date();
    const maxAge = 60 * 60 * 24 * 30; // 30 days

    return this.entityTransactionService.transaction<
      TokenDto & { isExistingUser: boolean }
    >(async (entityManager) => {
      const {
        userRepository,
        sessionRepository,
        authRepository,
        agencyRepository,
        agencyProfileRepository,
        agencyRoleRepository,
      } = this.transactionalRepositories(entityManager);

      const existingUser = await userRepository.findOne({
        where: { username: userInfo.email, entity_role: 'agency' },
      });

      const isExistingUser = !!existingUser;

      let user: UserEntity<AgencyEntity>;

      // console.log('LinkedIn OIDC data collected:', userInfo);

      if (isExistingUser) {
        user = existingUser as UserEntity<AgencyEntity>;
        await userRepository.update(
          { id: user.id },
          {
            last_login_at: now,
            ...(user.registered_at ? {} : { registered_at: now }),
          },
        );
      } else {
        const newUser = await userRepository.save({
          username: userInfo.email,
          password: '',
          entity_role: 'agency',
          registered_at: now,
          last_login_at: now,
        });

        user = newUser as UserEntity<AgencyEntity>;

        const agency = await agencyRepository.save({
          user,
        });

        const firstName = userInfo.given_name || '';
        const lastName = userInfo.family_name || '';
        const fullName = userInfo.name || `${firstName} ${lastName}`.trim();
        await agencyProfileRepository.save({
          contact_name: fullName,
          contact_email: userInfo.email,
          company_email: userInfo.email,
          agency,
        });

        await agencyRoleRepository.save({
          agency,
          role: 'leader',
        });
      }

      let session = await sessionRepository.findOne({
        where: { user: { id: user.id } },
        relations: { auth: true },
      });

      if (!session) {
        session = await sessionRepository.save({
          user,
          signed_at: now,
        });

        await authRepository.save({
          session,
          state: 'signin',
          requested_at: now,
          provider: 'linkedin',
        });
      } else {
        await sessionRepository.update(
          { id: session.id },
          {
            signed_at: now,
          },
        );

        if (session.auth) {
          await authRepository.update(
            { id: session.auth.id },
            {
              state: 'signin',
              requested_at: now,
              provider: 'linkedin',
            },
          );
        } else {
          await authRepository.save({
            session,
            state: 'signin',
            requested_at: now,
            provider: 'linkedin',
          });
        }
      }

      const token = this.jwtService.createToken(
        {
          payload: {
            id: session.id,
          },
        },
        maxAge,
      );

      return { token, maxAge, isExistingUser };
    });
  }

  private generateRandomState(): string {
    return (
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15)
    );
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      userRepository: this.userRepository.transactional(entityManager),
      sessionRepository: this.sessionRepository.transactional(entityManager),
      authRepository: this.authRepository.transactional(entityManager),
      agencyRepository: this.agencyRepository.transactional(entityManager),
      agencyProfileRepository:
        this.agencyProfileRepository.transactional(entityManager),
      agencyRoleRepository:
        this.agencyRoleRepository.transactional(entityManager),
    };
  }
}
