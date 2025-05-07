import { Injectable } from '@nestjs/common';
import { ProfileDto } from './client.dtos';
import { SessionEntity } from 'src/entities/session.entity';
import { UserEntity } from 'src/entities/user.entity';
import { ClientProfileRepository } from 'src/entities/client/client_profile.entity';
import { ClientEntity } from 'src/entities/client/client.entity';

@Injectable()
export class ClientProfileService {
  constructor(
    private readonly clientProfileRepository: ClientProfileRepository,
  ) {}

  async saveProfile(
    session: SessionEntity & {
      user: UserEntity<ClientEntity>;
    },
    body: ProfileDto,
  ): Promise<void> {
    const entity = session.user.entity;

    if (body.id) {
      const data = { ...body };
      delete data.id;
      await this.clientProfileRepository.update({ id: body.id }, data);
    } else
      await this.clientProfileRepository.save({
        ...body,
        client: entity,
      });
  }
}
