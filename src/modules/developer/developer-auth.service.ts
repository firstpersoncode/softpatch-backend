import { UnauthorizedException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeveloperEntity } from 'src/entities/developer/developer.entity';
import { TokenDto, UserDto } from 'src/dtos/auth.dtos';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { AuthEntity } from 'src/entities/auth.entity';

@Injectable()
export class DeveloperAuthService {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepository: Repository<SessionEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(AuthEntity)
    private readonly authRepository: Repository<AuthEntity>,
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
    private readonly jwtService: JWTService,
  ) {}

  async signUp(body: UserDto): Promise<TokenDto> {
    const currUser = await this.userRepository.findOne({
      where: { username: body.username, entity_role: 'developer' },
    });

    if (currUser) throw new UnauthorizedException('User already exists.');

    const now = new Date();

    const encryptedPassword = await encodePassword(body.password);

    const newUser = await this.userRepository.save({
      username: body.username,
      password: encryptedPassword,
      entity_role: 'developer',
      registered_at: now,
    });

    const session = await this.sessionRepository.save({
      user: newUser,
      signed_at: now,
    });

    await this.developerRepository.save({ user: newUser });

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

    if (!currUser.registered_at) {
      currUser.registered_at = now;
      await this.userRepository.update(
        { id: currUser.id },
        {
          registered_at: now,
        },
      );
    }

    let currSession = await this.sessionRepository.findOne({
      where: { user: { id: currUser.id } },
      relations: { auth: true },
    });

    if (!currSession) {
      currSession = await this.sessionRepository.save({
        user: currUser,
        signed_at: now,
      });

      await this.authRepository.save({
        session: currSession,
        state: 'signin',
        requested_at: now,
      });
    } else {
      await this.sessionRepository.update(
        { id: currSession.id },
        {
          signed_at: now,
        },
      );

      if (currSession.auth)
        await this.authRepository.update(
          { id: currSession.auth.id },
          {
            state: 'signin',
            requested_at: now,
          },
        );
      else
        await this.authRepository.save({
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
  }

  async signOut(
    session: SessionEntity & {
      user: UserEntity & {
        entity: DeveloperEntity;
      };
    },
  ): Promise<void> {
    await this.sessionRepository.delete({ id: session.id });
  }
}
