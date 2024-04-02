import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminEntity } from 'src/entities/admin.entity';
import { SessionDto } from 'src/dtos/auth.dtos';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(AdminEntity)
    private readonly adminRepository: Repository<AdminEntity>,
  ) {}

  async getUser(session: SessionDto): Promise<AdminEntity & { type: string }> {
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
