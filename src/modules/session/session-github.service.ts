import { Injectable } from '@nestjs/common';
import { JWTService } from 'src/services/jwt.service';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { AuthStateDto, GithubService } from 'src/services/github.service';

@Injectable()
export class SessionGithubService {
  constructor(
    private readonly tokenRepository: TokenRepository,
    private readonly jwtService: JWTService,
    private readonly githubService: GithubService,
  ) {}

  async signIn(session: TokenEntity, state: AuthStateDto) {
    const oauthUrl = await this.githubService.initiateAuth({
      ...state,
      sessionId: session.id,
    });
    return oauthUrl;
  }

  async handleCallback(code: string, state: string) {
    const authState = JSON.parse(state) as AuthStateDto;
    const authToken = await this.githubService.getAuthToken(code, authState);

    // Redirect URL back to frontend with success
    const redirectUrl = `${authState.frontendUrl}#token=${authToken.token}&maxAge=${authToken.maxAge}&provider=github`;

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
      },
      relations: { user: true },
    });

    if (!session?.user) {
      throw new Error('User not found for the given session');
    }

    return token;
  }
}
