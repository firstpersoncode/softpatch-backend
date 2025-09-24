import { UnauthorizedException, Injectable } from '@nestjs/common';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { TokenDto, UserDto } from 'src/dtos/auth.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { AuthEntity } from 'src/entities/auth.entity';
import { MoreThan } from 'typeorm';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
@Injectable()
export class DeveloperAuthService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
    private readonly tokenRepository: TokenRepository,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  async signUp(body: UserDto): Promise<TokenDto> {
    const currUser = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'developer' },
    });

    if (currUser && !!currUser.last_login_at)
      throw new UnauthorizedException('User already exists.');

    const now = new Date();

    const encryptedPassword = await encodePassword(body.password);

    return this.entityTransactionService.transaction<TokenDto>(
      async (entityManager) => {
        const userRepository = entityManager.getRepository(UserEntity);
        const sessionRepository = entityManager.getRepository(SessionEntity);
        const developerRepository =
          entityManager.getRepository(DeveloperEntity);
        const authRepository = entityManager.getRepository(AuthEntity);

        let user: UserEntity<DeveloperEntity> =
          currUser as UserEntity<DeveloperEntity>;
        if (!user) {
          user = (await userRepository.save({
            username: body.username,
            password: encryptedPassword,
            entity_role: 'developer',
            registered_at: now,
          })) as UserEntity<DeveloperEntity>;

          await developerRepository.save({ user });
        } else {
          await userRepository.update(
            { id: user.id },
            {
              password: encryptedPassword,
              // last_login_at: now,
              ...(user.registered_at ? {} : { registered_at: now }),
            },
          );
        }

        // const zoho_ref = await this.zohoMiddlewareService.createContact({
        //   ...newDeveloper,
        //   user: newUser as UserEntity<DeveloperEntity>,
        // });

        // await developerRepository.update({ id: newDeveloper.id }, { zoho_ref });

        const session = await sessionRepository.save({
          user,
          signed_at: now,
        });

        await authRepository.save({
          session,
          state: 'signin',
          requested_at: now,
        });

        const maxAge = 60 * 60 * 24 * 30;

        const token = this.jwtService.createToken(
          {
            payload: {
              id: session.id,
            },
          },
          maxAge,
        );

        return { token, maxAge };
      },
    );
  }

  async signIn(body: UserDto): Promise<TokenDto> {
    const currUser = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'developer' },
      relations: { notifications: true },
    });

    if (!currUser)
      throw new UnauthorizedException(
        'Invalid email and/or password, please try again.',
      );

    const isValidPassword = await comparePassword(
      body.password,
      currUser.password,
    );

    if (!isValidPassword)
      throw new UnauthorizedException(
        'Invalid email and/or password, please try again.',
      );

    const now = new Date();
    const maxAge = 60 * 60 * 24 * 30;

    return this.entityTransactionService.transaction<TokenDto>(
      async (entityManager) => {
        const userRepository = entityManager.getRepository(UserEntity);
        const sessionRepository = entityManager.getRepository(SessionEntity);
        const authRepository = entityManager.getRepository(AuthEntity);

        await userRepository.update(
          { id: currUser.id },
          {
            last_login_at: now,
            ...(currUser.registered_at ? {} : { registered_at: now }),
          },
        );

        let currSession = await sessionRepository.findOne({
          where: { user: { id: currUser.id } },
          relations: { auth: true },
        });

        if (!currSession) {
          currSession = await sessionRepository.save({
            user: currUser,
            signed_at: now,
          });

          await authRepository.save({
            session: currSession,
            state: 'signin',
            requested_at: now,
          });
        } else {
          await sessionRepository.update(
            { id: currSession.id },
            {
              signed_at: now,
            },
          );

          if (currSession.auth)
            await authRepository.update(
              { id: currSession.auth.id },
              {
                state: 'signin',
                requested_at: now,
              },
            );
          else
            await authRepository.save({
              session: currSession,
              state: 'signin',
              requested_at: now,
            });
        }

        const token = this.jwtService.createToken(
          {
            payload: {
              id: currSession.id,
            },
          },
          maxAge,
        );

        return { token, maxAge };
      },
    );
  }

  async signOut(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<void> {
    await this.sessionRepository.delete({ id: session.id });
  }

  async acceptInvitation(
    token: string,
  ): Promise<TokenDto & { isNew: boolean }> {
    if (!token) throw new UnauthorizedException('Invalid token.');

    const decoded = this.jwtService.decodeToken<{
      id: number;
      user: number;
      organization?: number;
      value: string;
    }>(token);

    const now = new Date();
    if (!decoded || !decoded.payload || !decoded.payload.id)
      throw new UnauthorizedException('Invalid token.');
    const savedToken = await this.tokenRepository.findOne({
      where: {
        id: decoded.payload.id,
        user: { id: decoded.payload.user },
        key: 'invitation',
        expired_at: MoreThan(now),
        ownerRef: decoded.payload.organization,
      },
      relations: { user: true },
    });

    if (!savedToken) throw new UnauthorizedException('Invalid token.');

    const isValidPassword = await comparePassword(
      decoded.payload.value,
      savedToken.value,
    );

    if (!isValidPassword) throw new UnauthorizedException('Invalid token.');

    const user = savedToken.user as UserEntity<DeveloperEntity>;
    if (!user) throw new UnauthorizedException('Invalid token.');

    const isNew = !user.last_login_at;
    const authState = isNew ? 'request-password-verified' : 'signin';
    const maxAge = isNew ? 1 * 60 * 60 : 60 * 60 * 24 * 30;

    return this.entityTransactionService.transaction<
      TokenDto & { isNew: boolean }
    >(async (entityManager) => {
      const sessionRepository = entityManager.getRepository(SessionEntity);
      const authRepository = entityManager.getRepository(AuthEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);

      await tokenRepository.delete({ id: savedToken.id });

      let currSession = await sessionRepository.findOne({
        where: { user: { id: user.id } },
        relations: { auth: true },
      });

      if (!currSession) {
        currSession = await sessionRepository.save({
          user,
          signed_at: now,
        });

        await authRepository.save({
          session: currSession,
          state: authState,
          requested_at: now,
        });
      } else {
        await sessionRepository.update(
          {
            id: currSession.id,
          },
          {
            signed_at: now,
          },
        );

        if (currSession.auth) {
          await authRepository.update(
            { id: currSession.auth.id },
            {
              state: authState,
              requested_at: now,
            },
          );
        } else {
          await authRepository.save({
            session: currSession,
            state: authState,
            requested_at: now,
          });
        }
      }

      const token = this.jwtService.createToken(
        {
          payload: {
            id: currSession.id,
          },
        },
        maxAge,
      );

      return { token, maxAge, isNew };
    });
  }
}
