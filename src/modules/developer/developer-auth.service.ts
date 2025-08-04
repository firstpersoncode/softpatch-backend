import { UnauthorizedException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  DeveloperEntity,
  DeveloperRepository,
} from 'src/entities/developer/developer.entity';
import { TokenDto, UserDto } from 'src/dtos/auth.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
// import { ZohoMiddlewareService } from 'src/services/zoho-middleware.service';
import { AuthRepository } from 'src/entities/auth.entity';
@Injectable()
export class DeveloperAuthService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
    // private readonly zohoMiddlewareService: ZohoMiddlewareService,
  ) {}

  async signUp(body: UserDto): Promise<TokenDto> {
    const currUser = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'developer' },
    });

    if (currUser) throw new UnauthorizedException('User already exists.');

    const now = new Date();

    const encryptedPassword = await encodePassword(body.password);

    return this.entityTransactionService.transaction<TokenDto>(
      async (entityManager) => {
        const {
          userRepository,
          sessionRepository,
          developerRepository,
          authRepository,
        } = this.transactionalRepositories(entityManager);

        const newUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'developer',
          // registered_at: now,
        });

        const session = await sessionRepository.save({
          user: newUser,
          signed_at: now,
        });

        await authRepository.save({
          session,
          state: 'signin',
          requested_at: now,
        });

        await developerRepository.save({ user: newUser });

        // const zoho_ref = await this.zohoMiddlewareService.createContact({
        //   ...newDeveloper,
        //   user: newUser as UserEntity<DeveloperEntity>,
        // });

        // await developerRepository.update({ id: newDeveloper.id }, { zoho_ref });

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
        const { userRepository, sessionRepository, authRepository } =
          this.transactionalRepositories(entityManager);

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

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      sessionRepository: this.sessionRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
      authRepository: this.authRepository.transactional(entityManager),
      developerRepository:
        this.developerRepository.transactional(entityManager),
    };
  }
}
