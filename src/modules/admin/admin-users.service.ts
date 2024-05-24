import {
  UnauthorizedException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { generatePassword } from 'src/utils/helper';
import { encodePassword } from 'src/utils/bcrypt';
import { SendgridService } from 'src/services/sendgrid.service';
import { MailDataRequired } from '@sendgrid/mail';
import { AgencyEntity } from 'src/entities/agency.entity';
import { DeveloperEntity } from 'src/entities/developer.entity';
import { InvitedUserDto } from './admin.dtos';
import { AVAILABLE_ROLES } from 'src/utils/const';
import { SessionDto } from 'src/dtos/auth.dtos';
import { JWTService } from 'src/services/jwt.service';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly adminRepository: Repository<AdminEntity>,
    @InjectRepository(AgencyEntity)
    private readonly agencyRepository: Repository<AgencyEntity>,
    @InjectRepository(DeveloperEntity)
    private readonly developerRepository: Repository<DeveloperEntity>,
    private readonly sendgridService: SendgridService,
    private readonly jwtService: JWTService,
  ) {}

  async getUsers(
    session: SessionDto,
  ): Promise<(AdminEntity | AgencyEntity | DeveloperEntity)[]> {
    const admins = await this.adminRepository.find({
      where: { id: Not(session.id) },
      select: {
        id: true,
        username: true,
        created_at: true,
        registered_at: true,
      },
      order: { created_at: 'DESC' },
    });

    const agencies = await this.agencyRepository.find({
      select: {
        id: true,
        username: true,
        created_at: true,
        registered_at: true,
      },
      relations: {
        profile: true,
      },
      order: { created_at: 'DESC' },
    });

    const developers = await this.developerRepository.find({
      where: { active: true },
      select: {
        id: true,
        username: true,
        created_at: true,
        registered_at: true,
      },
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

  async inviteUser(
    session: SessionDto,
    body: InvitedUserDto,
  ): Promise<(AdminEntity | AgencyEntity | DeveloperEntity)[]> {
    if (!body.role || !AVAILABLE_ROLES.includes(body.role))
      throw new UnauthorizedException('Invalid role');

    switch (body.role) {
      case 'admin': {
        await this.inviteAdmin(body);
        break;
      }
      case 'agency': {
        await this.inviteAgency(body);
        break;
      }
      case 'developer': {
        await this.inviteDeveloper(body);
        break;
      }
    }

    return this.getUsers(session);
  }

  async inviteAdmin(body: InvitedUserDto): Promise<void> {
    let user: AdminEntity;

    try {
      user = await this.adminRepository.findOne({
        where: { username: body.username },
      });

      if (user) throw new UnauthorizedException('user already exists');

      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      user = await this.adminRepository.save({
        username: body.username,
        password: encryptedPassword,
      });

      const tokenSession = this.jwtService.createToken({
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
          <p style="text-align:center;">Password: <strong style="font-size: 18px;">${password}</strong></p>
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

      if (user) throw new UnauthorizedException('user already exists');

      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      user = await this.agencyRepository.save({
        username: body.username,
        password: encryptedPassword,
      });

      const tokenSession = this.jwtService.createToken({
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

      if (user) throw new UnauthorizedException('user already exists');

      const password = generatePassword();
      const encryptedPassword = await encodePassword(password);

      user = await this.developerRepository.save({
        username: body.username,
        password: encryptedPassword,
      });

      const tokenSession = this.jwtService.createToken({
        payload: {
          id: user.id,
          role: 'developer',
          type: 'invitation',
        },
      });

      const emailTemplate = {
        subject: 'You are invited as a Developer of Softpatch',
        to: body.username,
        html: `
          <p style="text-align:center;font-size:24px;font-weight:600;">You are invited!</p>
          <p style="text-align:center;">Lorem ipsum dolor sit amet, consectur adipiscing elit, sed do eiusmod tempor.</p>
          <a href="https://developers.softpatch.online/invitation?token=${tokenSession}" target="_blank"><button style="width: 100%; padding: 12px;background-color: #6E8F59; color: #fff;">Sign up here</button></a>
          `,
      };

      await this.sendgridService.send(emailTemplate as MailDataRequired);

      console.log(
        `Email successfully dispatched to ${emailTemplate.to as string}`,
      );
    } catch (err) {
      throw new InternalServerErrorException(err.message);
    }
  }
}
