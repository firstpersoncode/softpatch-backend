import { UnauthorizedException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  AgencyEntity,
  AgencyRepository,
} from 'src/entities/agency/agency.entity';
import { TokenDto, UserDto } from 'src/dtos/auth.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';
import { SessionEntity, SessionRepository } from 'src/entities/session.entity';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { AuthRepository } from 'src/entities/auth.entity';
import { AgencyRoleRepository } from 'src/entities/agency/agency_role.entity';

@Injectable()
export class AgencyAuthService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly userRepository: UserRepository,
    private readonly authRepository: AuthRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly agencyRoleRepository: AgencyRoleRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
  ) {}

  async signUp(body: UserDto): Promise<TokenDto> {
    const currUser = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'agency' },
    });

    if (currUser) throw new UnauthorizedException('User already exists.');

    const now = new Date();

    const encryptedPassword = await encodePassword(body.password);

    return this.entityTransactionService.transaction<TokenDto>(
      async (entityManager) => {
        const {
          userRepository,
          sessionRepository,
          agencyRepository,
          agencyRoleRepository,
          authRepository,
        } = this.transactionalRepositories(entityManager);

        const newUser = await userRepository.save({
          username: body.username,
          password: encryptedPassword,
          entity_role: 'agency',
          registered_at: now,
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

        const agency = await agencyRepository.save({ user: newUser });

        await agencyRoleRepository.save({
          agency,
          role: 'leader',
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
      where: { username: body.username, entity_role: 'agency' },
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

        const maxAge = 60 * 60 * 24 * 30;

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
      user: UserEntity<AgencyEntity>;
    },
  ): Promise<void> {
    await this.sessionRepository.delete({ id: session.id });
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      sessionRepository: this.sessionRepository.transactional(entityManager),
      userRepository: this.userRepository.transactional(entityManager),
      authRepository: this.authRepository.transactional(entityManager),
      agencyRepository: this.agencyRepository.transactional(entityManager),
      agencyRoleRepository:
        this.agencyRoleRepository.transactional(entityManager),
    };
  }
}
