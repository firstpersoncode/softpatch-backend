import { UnauthorizedException, Injectable } from '@nestjs/common';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { JWTService } from 'src/services/jwt.service';
import { UserEntity, UserRepository } from 'src/entities/user.entity';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { TalentEntity } from 'src/entities/talent/talent.entity';
import { TokenEntity, TokenRepository } from 'src/entities/token.entity';
import { MoreThan } from 'typeorm';
import { generateOTP } from 'src/utils/helper';
import { RecruiterEntity } from 'src/entities/recruiter/recruiter.entity';
import { AgencyEntity } from 'src/entities/agency/agency.entity';
import { AgencyMemberEntity } from 'src/entities/agency/agency_member.entity';
import { AgencyProfileEntity } from 'src/entities/agency/agency_profile.entity';
import { CompanyEntity } from 'src/entities/company/company.entity';
import { CompanyProfileEntity } from 'src/entities/company/company_profile.entity';
import { RabbitMQService } from 'src/services/rabbitmq.service';
import { CacheService } from 'src/services/cache.service';
import { tokenCacheKey } from 'src/utils/cacheKeys';

@Injectable()
export class SessionService {
  constructor(
    private readonly tokenRepository: TokenRepository,
    private readonly userRepository: UserRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly jwtService: JWTService,
    private readonly rabbitMqService: RabbitMQService,
    private readonly cacheService: CacheService,
  ) {}

  async getAndVerifyUser(session: TokenEntity) {
    const user = session.user;
    delete user.password;

    const now = new Date();

    // TODO: Remove this once email verification checker endpoint is added
    if (!user.email_verified) {
      // check if email verification token already exists
      const existingToken = await this.tokenRepository.findOne({
        where: {
          user: {
            id: user.id,
            active: true,
            entity_role: user.entity_role as any,
          },
          key: 'email_verification',
          expired_at: MoreThan(now),
        },
      });

      if (existingToken) {
        // if token exists, do not resend email
        // throw new UnauthorizedException('Email not verified.');
        return user;
      }

      // generate new token for email verification
      const otp = generateOTP();
      const maxAge = 60 * 15; // 15 minutes
      const _token = await this.tokenRepository.save({
        user: user,
        key: 'email_verification',
        state: { otp: otp.join('') },
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      const token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: user.entity_role,
          },
        },
        maxAge,
      );

      try {
        await this.rabbitMqService.connect();
        await this.rabbitMqService.publish('email.send', {
          subject: 'Verify your email address',
          to: user.email,
          html: {
            header: 'Verify your email address using this OTP.',
            body: `<p style="text-align: center; font-size: 32px; font-weight: 600;">${otp.join(
              '',
            )}</p>`,
            banner: 'request_password.png',
          },
        });
      } catch (err) {
        console.error(err.message);
      }

      return { ...user, token, maxAge };
    }

    return user;
  }

  async signUp(body: {
    email: string;
    password: string;
    role: 'talent' | 'recruiter';
  }): Promise<{
    token: string;
    maxAge: number;
  }> {
    const currUser = await this.userRepository.findOne({
      where: { email: body.email, entity_role: body.role as any },
    });

    if (currUser && !!currUser.registered_at)
      throw new UnauthorizedException('User already exists.');

    const now = new Date();

    const encryptedPassword = await encodePassword(body.password);

    return this.entityTransactionService.transaction<{
      token: string;
      maxAge: number;
    }>(async (entityManager) => {
      const userRepository = entityManager.getRepository(UserEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);

      let user: UserEntity = currUser as UserEntity;
      if (!user) {
        user = (await userRepository.save({
          email: body.email,
          password: encryptedPassword,
          entity_role: body.role as any,
          last_login_at: now,
          registered_at: now,
        })) as UserEntity;

        if (body.role === 'talent') {
          const talentRepository = entityManager.getRepository(TalentEntity);
          await talentRepository.save({ user });
        } else if (body.role === 'recruiter') {
          const recruiterRepository =
            entityManager.getRepository(RecruiterEntity);
          const agencyRepository = entityManager.getRepository(AgencyEntity);
          const agencyProfileRepository =
            entityManager.getRepository(AgencyProfileEntity);
          const agencyMemberRepository =
            entityManager.getRepository(AgencyMemberEntity);
          const companyRepository = entityManager.getRepository(CompanyEntity);
          const companyProfileRepository =
            entityManager.getRepository(CompanyProfileEntity);
          const defaultAgency = await agencyRepository.save({});
          const agencyName = body.email.split('@')[0] + ' Org';
          await agencyProfileRepository.save({
            name: agencyName,
            agency: defaultAgency,
          });
          const defaultCompany = await companyRepository.save({
            agency: defaultAgency,
          });
          const companyName = body.email.split('@')[0] + ' Co';
          await companyProfileRepository.save({
            name: companyName,
            company: defaultCompany,
          });

          const recruiter = await recruiterRepository.save({ user });

          await agencyMemberRepository.save({
            agency: defaultAgency,
            recruiter,
            role: 'owner',
          });
        }
      } else {
        await userRepository.update(
          { id: user.id },
          {
            password: encryptedPassword,
            last_login_at: now,
            registered_at: now,
          },
        );
      }

      const maxAge = 60 * 60 * 24 * 30;

      // in case there are any existing session tokens, delete them
      await tokenRepository.delete({ user: { id: user.id }, key: 'session' });

      const _token = await tokenRepository.save({
        user,
        key: 'session',
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      const token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: user.entity_role,
          },
        },
        maxAge,
      );

      return { token, maxAge };
    });
  }

  async signIn(body: { email: string; password: string }): Promise<{
    token: string;
    maxAge: number;
  }> {
    const currUser = await this.userRepository.findOne({
      where: { email: body.email },
      select: {
        password: true,
        id: true,
        entity_role: true,
        registered_at: true,
      },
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

    return this.entityTransactionService.transaction<{
      token: string;
      maxAge: number;
    }>(async (entityManager) => {
      const userRepository = entityManager.getRepository(UserEntity);
      const tokenRepository = entityManager.getRepository(TokenEntity);

      await userRepository.update(
        { id: currUser.id },
        {
          last_login_at: now,
          ...(currUser.registered_at ? {} : { registered_at: now }),
        },
      );

      // in case there are any existing session tokens, delete them
      await tokenRepository.delete({
        user: { id: currUser.id },
        key: 'session',
      });

      const _token = await tokenRepository.save({
        user: currUser,
        key: 'session',
        created_at: now,
        expired_at: new Date(now.getTime() + maxAge * 1000),
      });

      const token = this.jwtService.createToken(
        {
          payload: {
            sub: _token.id,
            role: currUser.entity_role,
          },
        },
        maxAge,
      );

      return { token, maxAge };
    });
  }

  async signOut(session: TokenEntity): Promise<void> {
    await this.tokenRepository.delete({ id: session.id });
    const cacheKey = tokenCacheKey(session.id);
    this.cacheService.invalidate(cacheKey);
  }
}
