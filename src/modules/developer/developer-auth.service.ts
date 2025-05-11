import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { EntityManager, ILike } from 'typeorm';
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
import { DeveloperProfileService } from './developer-profile.service';
import { NotificationRepository } from 'src/entities/notification.entity';
import { MailDataRequired } from '@sendgrid/mail';
import { SendgridService } from 'src/services/sendgrid.service';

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
    private readonly developerProfileService: DeveloperProfileService,
    private readonly notificationRepository: NotificationRepository,
    private readonly sendgridService: SendgridService,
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
          // registered_at: now,
        });

        const session = await sessionRepository.save({
          user: newUser,
          signed_at: now,
        });

        const newDeveloper = await developerRepository.save({ user: newUser });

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
    let token: string;
    let setScheduler = false;
    const maxAge = 60 * 60 * 24 * 30;
    await this.entityTransactionService.transaction<void>(
      async (entityManager) => {
        const { userRepository, sessionRepository, authRepository } =
          this.transactionalRepositories(entityManager);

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

        token = this.jwtService.createToken(
          {
            payload: {
              id: currSession.id,
            },
          },
          maxAge,
        );

        if (!currUser.registered_at) {
          setScheduler = true;
          // currUser.registered_at = now;
          await userRepository.update(
            { id: currUser.id },
            {
              registered_at: now,
            },
          );
        }

        // return { token, maxAge };
      },
    );

    if (setScheduler) {
      await this.profileReminder(currUser as UserEntity<DeveloperEntity>);
    }

    return { token, maxAge };
  }

  async signOut(
    session: SessionEntity & {
      user: UserEntity<DeveloperEntity>;
    },
  ): Promise<void> {
    await this.sessionRepository.delete({ id: session.id });
  }

  async profileReminder(user: UserEntity<DeveloperEntity>) {
    /* eslint-disable @typescript-eslint/no-var-requires */
    // schedule notification to send profile completion reminder
    const schedule = require('node-schedule');
    let rule = new schedule.RecurrenceRule();
    rule.hour = 15;
    rule.minute = 0;
    rule.dayOfWeek = [0, 2, 4, 6]; // Run on Sun, Tue, Thu, Sat to achieve every 2 days

    if (!['prod', 'production'].includes(process.env.BUILD_ENV))
      rule = '*/1 * * * *';

    const job = schedule.scheduleJob(rule, async () => {
      const notifications = await this.notificationRepository.find({
        where: {
          user: { id: user.id },
          types: ILike('%EMAIL%'),
          name: 'PROFILE_COMPLETION_REMINDER',
        },
      });

      if (notifications.length >= 4) {
        console.log(
          `Profile completion reminder already sent to ${user.username}.`,
        );
        job.cancel();
        return;
      }

      const developer = await this.developerRepository.findOne({
        where: { user: { id: user.id } },
        relations: {
          profile: true,
          educations: true,
          certifications: true,
          experiences: true,
          projects: { frameworks: true },
          skills: true,
        },
      });

      const { total } =
        this.developerProfileService.calculateProfileCompletion(developer);

      if (total >= 100) {
        console.log(
          `Profile is already complete for ${user.username}. No need to send reminder.`,
        );
        job.cancel();
        return;
      }

      const notification = await this.notificationRepository.save({
        user,
        types: 'APP,EMAIL',
        name: 'PROFILE_COMPLETION_REMINDER',
        payload: {
          subject: 'Softpatch Profile Completion Reminder',
          message: `Hey there! Your profile is <strong style="font-size:18px;color:#6E8F59;">${total}%</strong> complete!<br>Developers with complete profiles are <strong>5x more likely</strong> to get matched with top opportunities. <a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(user.username)}" target="_blank" style="color: #6E8F59; font-weight: bold; cursor: pointer;">Take a few minutes now to stand out from the crowd.</a>`,
        },
      });

      const emailTemplate = {
        subject: notification.payload.subject,
        to: user.username,
        html: `
          <div style="text-align: left;">
            <span style="vertical-align: middle;">
              <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/logo.png" alt="LOGO" style="display: inline-block; width:34px;">
            </span>
            <h1 style="margin-left: 8px; font-size: 24px; font-weight: 600; display: inline-block; vertical-align: middle;">softpatch</h1>
          </div>
          <p style="text-align:center;font-size:24px;font-weight:600;">You're Almost There!</p>
          <img src="https://softpatch-notifications.s3.ap-southeast-1.amazonaws.com/notifications/invited.png" alt="Invited" style="display: block; margin: 0 auto;">
          <p style="text-align:center;">${notification.payload.message}</p>
          <div style="text-align:center;margin-top:20px;"><a href="${process.env.APP_FRONTEND_DEVELOPER_URI}/profile?uid=${encodeURIComponent(user.username)}" target="_blank"><button style="min-width: 200px; padding: 12px;background-color: #6E8F59; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Complete Your Profile Now</button></a></div>
        `,
      };

      try {
        await this.sendgridService.send(emailTemplate as MailDataRequired);
        console.log(
          `Email sent to ${user.username} with subject: ${notification.payload.subject}`,
        );
      } catch (err) {
        throw new InternalServerErrorException(err.message);
      }
    });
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
