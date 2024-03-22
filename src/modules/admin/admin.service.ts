import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { Request, Response } from 'express';
import {
  TokenOTP,
  TokenSession,
  createToken,
  decodeToken,
} from 'src/utils/jwt';
import {
  OTPDto,
  UserDto,
  UserEmailDto,
  UserPasswordDto,
} from 'src/dtos/auth.dtos';
import {
  generateOTP,
  generatePassword,
  validateEmail,
  validatePassword,
} from 'src/utils/helper';
import { comparePassword, encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyEntity } from 'src/entities/agency.entity';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { InvitedUserDto } from './admin.dtos';
import { AVAILABLE_ROLES } from 'src/utils/const';
@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly adminRepository: Repository<AdminEntity>,
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
    private readonly sendgridService: SendgridService,
  ) {}

  async signUp(
    body: UserDto,
    res: Response,
  ): Promise<AdminEntity & { type: string }> {
    if (
      !body.username ||
      body.username.length < 8 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.adminRepository.findOne({
      where: { username: body.username },
    });

    if (currUser) throw new ForbiddenException('User already exists.');

    try {
      const newUser = await this.createUser(body);

      const token = createToken({
        payload: {
          id: newUser.id,
          role: 'admin',
          type: 'signup',
        },
      });

      res.cookie('session', token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      return { ...newUser, type: 'signup' };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async signIn(
    body: UserDto,
    res: Response,
  ): Promise<AdminEntity & { type: string }> {
    if (!body.username || !validateEmail(body.username))
      throw new ForbiddenException('Invalid email.');
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const currUser = await this.adminRepository.findOne({
      where: { username: body.username },
      select: {
        id: true,
        username: true,
        password: true,
      },
    });

    if (!currUser) throw new NotFoundException('User not found.');

    const isValidPassword = await comparePassword(
      body.password,
      currUser.password,
    );

    if (!isValidPassword) throw new ForbiddenException('Invalid password.');

    const token = createToken({
      payload: {
        id: currUser.id,
        role: 'admin',
        type: 'signin',
      },
    });

    res.cookie('session', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    delete currUser.password;

    return { ...currUser, type: 'signin' };
  }

  async getUser(req: Request): Promise<AdminEntity & { type: string }> {
    const token = req.cookies.session;
    const decodedToken = decodeToken<TokenSession>(token);

    const user = await this.adminRepository.findOne({
      where: { id: decodedToken.payload.id },
      select: {
        id: true,
        username: true,
      },
    });

    return { ...user, type: decodedToken.payload.type };
  }

  async createUser(user: UserDto): Promise<AdminEntity> {
    const encryptedPassword = await encodePassword(user.password);

    return this.adminRepository.save({
      username: user.username,
      password: encryptedPassword,
    });
  }

  async requestPassword(
    body: UserEmailDto,
    res: Response,
  ): Promise<AdminEntity & { type: string }> {
    if (
      !body.username ||
      body.username.length < 8 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');

    const user = await this.adminRepository.findOne({
      where: { username: body.username },
      select: {
        id: true,
        username: true,
        password: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    try {
      const otp = generateOTP();
      const emailTemplate: MailDataRequired = {
        from: 'nasser.maronie@ut.services',
        subject: 'Request new password',
        to: user.username,
        html: `
        <p style="text-align:center;font-size:24px;font-weight:600;">Forgot your password?</p>
        <p style="text-align:center;">Here’s your verification code to reset your password.</p>
        <p style="text-align:center;font-size:32px;font-weight:600;">${otp.join(' ')}</p>
        `,
      };

      await this.sendgridService.send(emailTemplate);

      console.log(
        `Email successfully dispatched to ${emailTemplate.to as string}`,
      );

      const tokenSession = createToken({
        payload: {
          id: user.id,
          role: 'admin',
          type: 'request-password',
        },
      });

      res.cookie('session', tokenSession, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 60 * 1000,
      });

      const tokenRequestPassword = createToken(
        {
          payload: {
            otp: otp.join(''),
          },
        },
        user.password,
      );

      res.cookie('__rp', tokenRequestPassword, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        maxAge: 1 * 60 * 1000,
      });

      delete user.password;
      return { ...user, type: 'request-password' };
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async requestPasswordVerification(
    req: Request,
    res: Response,
    body: OTPDto,
  ): Promise<AdminEntity & { type: string }> {
    if (!body.otp) throw new ForbiddenException('OTP required');

    const tokenSession = req.cookies.session;
    const decodedTokenSession = decodeToken<TokenSession>(tokenSession);

    if (decodedTokenSession.payload.type !== 'request-password')
      throw new ForbiddenException('Request new password required');

    const user = await this.adminRepository.findOne({
      where: { id: decodedTokenSession.payload.id },
      select: {
        id: true,
        username: true,
        password: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const tokenRequestPassword = req.cookies.__rp;
    const decodedTokenRequestPassword = decodeToken<TokenOTP>(
      tokenRequestPassword,
      user.password,
    );

    if (!decodedTokenRequestPassword.payload?.otp)
      throw new NotFoundException('Token OTP not found');

    if (body.otp !== decodedTokenRequestPassword.payload.otp)
      throw new ForbiddenException('Invalid OTP');

    const tokenSessionNewPassword = createToken({
      payload: {
        id: user.id,
        role: 'admin',
        type: 'new-password',
      },
    });

    res.cookie('session', tokenSessionNewPassword, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: 1 * 60 * 60 * 1000,
    });

    delete user.password;
    return { ...user, type: 'new-password' };
  }

  async updatePassword(
    req: Request,
    res: Response,
    body: UserPasswordDto,
  ): Promise<void> {
    if (!body.password || !validatePassword(body.password))
      throw new ForbiddenException('Invalid password.');

    const tokenSession = req.cookies.session;
    const decodedTokenSession = decodeToken<TokenSession>(tokenSession);

    const user = await this.adminRepository.findOne({
      where: { id: decodedTokenSession.payload.id },
      select: {
        id: true,
        username: true,
        password: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const newPasswordIsSame = await comparePassword(
      body.password,
      user.password,
    );

    if (newPasswordIsSame)
      throw new ForbiddenException(
        'Unable to create new password using old password',
      );

    try {
      const encryptedPassword = await encodePassword(body.password);
      await this.adminRepository.save({
        id: user.id,
        password: encryptedPassword,
      });
      res.clearCookie('session');
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async getUsers(
    req: Request,
  ): Promise<(AdminEntity | AgencyEntity | DeveloperEntity)[]> {
    const tokenSession = req.cookies.session;
    const decodedTokenSession = decodeToken<TokenSession>(tokenSession);

    const admins = await this.adminRepository.find({
      where: { id: Not(decodedTokenSession.payload.id) },
      select: { id: true, username: true, registered: true, created_at: true },
      order: { created_at: 'DESC' },
    });

    const agencies = await this.agencyRepository.find({
      select: { id: true, username: true, registered: true, created_at: true },
      relations: {
        profile: true,
      },
      order: { created_at: 'DESC' },
    });

    const developers = await this.developerRepository.find({
      where: { active: true },
      select: { id: true, username: true, registered: true, created_at: true },
      relations: {
        profile: true,
      },
      order: { created_at: 'DESC' },
    });

    return [
      ...admins.map((a) => ({ ...a, role: 'admin' })),
      ...agencies.map((a) => ({ ...a, role: 'agency' })),
      ...developers.map((a) => ({ ...a, role: 'developer' })),
    ].sort(
      (a, b) =>
        new Date(b.created_at).valueOf() - new Date(a.created_at).valueOf(),
    );
  }

  async inviteUser(body: InvitedUserDto): Promise<void> {
    if (
      !body.username ||
      body.username.length < 8 ||
      !validateEmail(body.username)
    )
      throw new ForbiddenException('Invalid email');

    if (!body.role || !AVAILABLE_ROLES.includes(body.role))
      throw new ForbiddenException('Invalid role');

    const inviters = {
      admin: this.inviteAdmin,
      agency: this.inviteAgency,
      developer: this.inviteDeveloper,
    };

    const inviter = inviters[body.role];

    await inviter(body);
  }

  async inviteAdmin(body: InvitedUserDto): Promise<void> {
    let user: AdminEntity;

    try {
      user = await this.adminRepository.findOne({
        where: { username: body.username },
      });

      if (user) throw new ForbiddenException('user already exists');

      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      user = await this.adminRepository.save({
        username: body.username,
        password: encryptedPassword,
        registered: false,
      });

      const tokenSession = createToken({
        payload: {
          id: user.id,
          role: 'admin',
          type: 'invitation',
        },
      });

      const emailTemplate: MailDataRequired = {
        from: 'nasser.maronie@ut.services',
        subject: 'You are invited as an Admin of Softpatch',
        to: body.username,
        html: `
        <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
        <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
        <a href="https://admin.softpatch.online/invitation?token=${tokenSession}" target="_blank"><button style="width: 100%; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a>
        `,
      };

      await this.sendgridService.send(emailTemplate);

      console.log(
        `Email successfully dispatched to ${emailTemplate.to as string}`,
      );
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async inviteAgency(body: InvitedUserDto): Promise<void> {
    let user: AgencyEntity;

    try {
      user = await this.agencyRepository.findOne({
        where: { username: body.username },
      });

      if (user) throw new ForbiddenException('user already exists');

      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      user = await this.agencyRepository.save({
        username: body.username,
        password: encryptedPassword,
        registered: false,
      });

      const tokenSession = createToken({
        payload: {
          id: user.id,
          role: 'agency',
          type: 'invitation',
        },
      });

      const emailTemplate: MailDataRequired = {
        from: 'nasser.maronie@ut.services',
        subject: 'You are invited as an Agency of Softpatch',
        to: body.username,
        html: `
        <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
        <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
        <a href="https://agency.softpatch.online/invitation?token=${tokenSession}" target="_blank"><button style="width: 100%; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a>
        `,
      };

      await this.sendgridService.send(emailTemplate);

      console.log(
        `Email successfully dispatched to ${emailTemplate.to as string}`,
      );
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }

  async inviteDeveloper(body: InvitedUserDto): Promise<void> {
    let user: DeveloperEntity;

    try {
      user = await this.developerRepository.findOne({
        where: { username: body.username, active: true },
      });

      if (user) throw new ForbiddenException('user already exists');

      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      user = await this.developerRepository.save({
        username: body.username,
        password: encryptedPassword,
        registered: false,
      });

      const tokenSession = createToken({
        payload: {
          id: user.id,
          role: 'developer',
          type: 'invitation',
        },
      });

      const emailTemplate: MailDataRequired = {
        from: 'nasser.maronie@ut.services',
        subject: 'You are invited as a Developer of Softpatch',
        to: body.username,
        html: `
        <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
        <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
        <a href="https://developers.softpatch.online/invitation?token=${tokenSession}" target="_blank"><button style="width: 100%; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a>
        `,
      };

      await this.sendgridService.send(emailTemplate);

      console.log(
        `Email successfully dispatched to ${emailTemplate.to as string}`,
      );
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
