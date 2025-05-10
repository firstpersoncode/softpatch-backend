import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  Column,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { UserEntity } from './user.entity';
import { AdminEntity } from './admin/admin.entity';
import { AgencyEntity } from './agency/agency.entity';
import { DeveloperEntity } from './developer/developer.entity';
import { ClientEntity } from './client/client.entity';

@Entity({ name: 'notifications' })
export class NotificationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column('jsonb')
  payload: Record<string, any>;

  @Column({ nullable: true })
  send_at: Date;

  @Column({ nullable: true })
  read_at: Date;

  @Column({ nullable: true, default: 'APP' })
  types: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => UserEntity, (user) => user.notifications, {
    onDelete: 'CASCADE',
  })
  user: UserEntity<AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity>;
}

@Injectable()
export class NotificationRepository extends TransactionalRepository<
  NotificationEntity,
  NotificationRepository
> {
  constructor(
    @InjectRepository(NotificationEntity)
    repository: Repository<NotificationEntity>,
  ) {
    super(NotificationEntity, repository);
  }

  transactional(entityManager: EntityManager): NotificationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new NotificationRepository(repository),
    );
  }
}
