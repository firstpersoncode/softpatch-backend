import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
  Column,
  Repository,
  EntityManager,
} from 'typeorm';
import { UserEntity } from '../user.entity';
import { AdminProfileEntity } from './admin_profile.entity';
import { Injectable } from '@nestjs/common';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { InjectRepository } from '@nestjs/typeorm';

@Entity({ name: 'admins' })
export class AdminEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'default' })
  role: string;

  @OneToOne(() => AdminProfileEntity, (profile) => profile.admin, {
    nullable: true,
  })
  @JoinColumn()
  profile: AdminProfileEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity<AdminEntity>;
}

@Injectable()
export class AdminRepository extends TransactionalRepository<
  AdminEntity,
  AdminRepository
> {
  constructor(
    @InjectRepository(AdminEntity)
    repository: Repository<AdminEntity>,
  ) {
    super(AdminEntity, repository);
  }

  transactional(entityManager: EntityManager): AdminRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new AdminRepository(repository),
    );
  }
}
