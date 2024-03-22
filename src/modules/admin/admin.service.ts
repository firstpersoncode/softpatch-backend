import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { Session } from 'src/utils/jwt';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly adminRepository: Repository<AdminEntity>,
  ) {}

  async getUser(session: Session): Promise<AdminEntity & { type: string }> {
    const user = await this.adminRepository.findOne({
      where: { id: session.id },
      select: {
        id: true,
        username: true,
      },
    });

    return { ...user, type: session.type };
  }
}
