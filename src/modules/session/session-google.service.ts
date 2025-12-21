import { Injectable } from '@nestjs/common';
import { JWTService } from 'src/services/jwt.service';
import { TokenRepository } from 'src/entities/token.entity';
import { AuthStateDto, GoogleService } from 'src/services/google.service';

@Injectable()
export class SessionGoogleService {
  constructor(
    private readonly tokenRepository: TokenRepository,
    private readonly jwtService: JWTService,
    private readonly googleService: GoogleService,
  ) {}

  async signIn(state: AuthStateDto) {
    const oauthUrl = await this.googleService.initiateAuth(state);
    return oauthUrl;
  }

  async handleCallback(code: string, state: string) {
    const authState = JSON.parse(state) as AuthStateDto;
    const authToken = await this.googleService.getAuthToken(code, authState);

    // Redirect URL back to frontend with success
    const redirectUrl = `${authState.frontendUrl}#token=${authToken.token}&maxAge=${authToken.maxAge}&provider=google&new_user=${
      authToken.isNewUser ? '1' : '0'
    }`;

    return redirectUrl;
  }

  async validateSession(token: string): Promise<string> {
    const _token = this.jwtService.decodeToken<{
      sub: number;
      role: string;
    }>(token);
    if (!_token?.payload) {
      throw new Error('Invalid session token');
    }
    const session = await this.tokenRepository.findOne({
      where: {
        id: _token.payload.sub,
        user: { active: true, entity_role: _token.payload.role as any },
        provider: 'google',
      },
      relations: { user: true },
    });

    if (!session?.user) {
      throw new Error('User not found for the given session');
    }

    return token;
  }
}
