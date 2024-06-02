import { UnauthorizedException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { TokenDto, UserDto } from 'src/dtos/auth.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { DeveloperRepository } from 'src/repositories/developer/developer.repository';
import { SessionRepository } from 'src/repositories/session.repository';
import { UserRepository } from 'src/repositories/user.repository';
import { AuthRepository } from 'src/repositories/auth.repository';
import { EntityTransactionService } from 'src/services/entity-transaction.service';

@Injectable()
export class DeveloperAuthService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly developerRepository: DeveloperRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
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
        const { userRepository, sessionRepository, developerRepository } =
          this.transactionalRepositories(entityManager);

        const newUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'developer',
          registered_at: now,
        });

        const session = await sessionRepository.save({
          user: newUser,
          signed_at: now,
        });

        await developerRepository.save({ user: newUser });

        const maxAge = 1 * 60 * 60;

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

    return this.entityTransactionService.transaction<TokenDto>(
      async (entityManager) => {
        const { userRepository, sessionRepository, authRepository } =
          this.transactionalRepositories(entityManager);

        if (!currUser.registered_at) {
          currUser.registered_at = now;
          await userRepository.update(
            { id: currUser.id },
            {
              registered_at: now,
            },
          );
        }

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

        const maxAge = 1 * 60 * 60;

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
