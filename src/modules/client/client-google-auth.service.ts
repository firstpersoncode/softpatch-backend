import { Injectable, UnauthorizedException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  ClientEntity,
  ClientRepository,
} from 'src/entities/client/client.entity';
import { TokenDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';
import { SessionRepository } from 'src/entities/session.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AuthRepository } from 'src/entities/auth.entity';
import axios from 'axios';
import { ClientProfileRepository } from 'src/entities/client/client_profile.entity';

interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
}

interface GoogleAuthRedirectResponse {
  redirectUrl: string;
}

@Injectable()
export class ClientGoogleAuthService {
  private readonly googleClientId = process.env.GOOGLE_CLIENT_ID;
  private readonly googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  private readonly googleRedirectUri = `${process.env.APP_URI}/api/client${process.env.GOOGLE_REDIRECT_URI}`;
  private readonly frontendUrl = process.env.APP_FRONTEND_CLIENT_URI;

  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly clientRepository: ClientRepository,
    private readonly clientProfileRepository: ClientProfileRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
  ) {}

  /**
   * Initiates Google OAuth flow by generating the Google authorization URL
   */
  async initiateGoogleAuth(): Promise<GoogleAuthRedirectResponse> {
    if (!this.googleClientId || !this.googleRedirectUri) {
      throw new UnauthorizedException('Google OAuth not configured');
    }

    const state = this.generateRandomState();
    const scope = 'openid email profile';

    const googleAuthUrl = new URL(
      'https://accounts.google.com/o/oauth2/v2/auth',
    );
    googleAuthUrl.searchParams.append('client_id', this.googleClientId);
    googleAuthUrl.searchParams.append('redirect_uri', this.googleRedirectUri);
    googleAuthUrl.searchParams.append('response_type', 'code');
    googleAuthUrl.searchParams.append('scope', scope);
    googleAuthUrl.searchParams.append('state', state);
    googleAuthUrl.searchParams.append('access_type', 'offline');
    googleAuthUrl.searchParams.append('prompt', 'consent');

    return {
      redirectUrl: googleAuthUrl.toString(),
    };
  }

  /**
   * Handles the Google OAuth callback and authenticates the user
   */
  async handleGoogleCallback(code: string): Promise<{ redirectUrl: string }> {
    if (!code) {
      return {
        redirectUrl: `${this.frontendUrl}/signin/google?error=access_denied`,
      };
    }

    try {
      // Exchange authorization code for access token
      const tokenResponse = await this.exchangeCodeForToken(code);

      // Get user info from Google
      const userInfo = await this.getUserInfo(tokenResponse.access_token);

      if (!userInfo.verified_email) {
        throw new UnauthorizedException('Email not verified with Google');
      }

      // Create or find user and create session
      const authResult = await this.createOrSignInUser(userInfo);

      // Redirect URL back to frontend with success
      const redirectUrl = `${this.frontendUrl}/signin/google?token=${authResult.token}&maxAge=${authResult.maxAge}&isExistingUser=${authResult.isExistingUser}`;

      return {
        redirectUrl,
      };
    } catch (error) {
      throw new UnauthorizedException(
        `Google authentication failed: ${error.message}`,
      );
    }
  }

  async validateGoogleSession(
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

    if (role !== 'client') {
      throw new UnauthorizedException('Unauthorized role for Google session');
    }

    return { token, maxAge };
  }

  /**
   * Exchanges authorization code for access token
   */
  private async exchangeCodeForToken(code: string): Promise<any> {
    const tokenUrl = 'https://oauth2.googleapis.com/token';

    const response = await axios.post(tokenUrl, {
      client_id: this.googleClientId,
      client_secret: this.googleClientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: this.googleRedirectUri,
    });

    return response.data;
  }

  /**
   * Gets user information from Google using access token
   */
  private async getUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    const userInfoUrl = `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${accessToken}`;

    const response = await axios.get(userInfoUrl);
    return response.data;
  }

  /**
   * Creates a new user or signs in existing user
   */
  private async createOrSignInUser(
    userInfo: GoogleUserInfo,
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
        clientRepository,
        clientProfileRepository,
      } = this.transactionalRepositories(entityManager);

      // Check if user already exists
      const existingUser = await userRepository.findOne({
        where: { username: userInfo.email, entity_role: 'client' },
      });

      const isExistingUser = !!existingUser;

      let user: UserEntity<ClientEntity>;

      if (isExistingUser) {
        // Update last login time for existing user
        user = existingUser as UserEntity<ClientEntity>;
        await userRepository.update(
          { id: user.id },
          {
            last_login_at: now,
            ...(user.registered_at ? {} : { registered_at: now }),
          },
        );
      } else {
        // Create new user
        const newUser = await userRepository.save({
          username: userInfo.email,
          password: '', // No password for OAuth users
          entity_role: 'client',
          registered_at: now,
          last_login_at: now,
        });

        user = newUser as UserEntity<ClientEntity>;

        // Create client profile
        const client = await clientRepository.save({
          user,
        });

        // Create client profile
        const firstName = userInfo.given_name || '';
        const lastName = userInfo.family_name || '';
        const fullName = userInfo.name || `${firstName} ${lastName}`.trim();
        await clientProfileRepository.save({
          name: fullName,
          company_email: userInfo.email,
          client,
        });
      }

      // Find existing session or create new one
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
          provider: 'google',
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
              provider: 'google',
            },
          );
        } else {
          await authRepository.save({
            session,
            state: 'signin',
            requested_at: now,
            provider: 'google',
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

  /**
   * Generates a random state parameter for OAuth security
   */
  private generateRandomState(): string {
    return (
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15)
    );
  }

  /**
   * Returns transactional repository instances
   */
  private transactionalRepositories(entityManager: EntityManager) {
    return {
      userRepository: this.userRepository.transactional(entityManager),
      sessionRepository: this.sessionRepository.transactional(entityManager),
      authRepository: this.authRepository.transactional(entityManager),
      clientRepository: this.clientRepository.transactional(entityManager),
      clientProfileRepository:
        this.clientProfileRepository.transactional(entityManager),
    };
  }
}
