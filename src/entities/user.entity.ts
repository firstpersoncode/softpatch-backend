import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { SessionEntity } from './session.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { AdminEntity } from './admin/admin.entity';
import { AgencyEntity } from './agency/agency.entity';
import { DeveloperEntity } from './developer/developer.entity';
import { ClientEntity } from './client/client.entity';
import { NotificationEntity } from './notification.entity';

@Entity({ name: 'users' })
export class UserEntity<EntityType> {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  username: string;

  @Column()
  password: string;

  @Column({ default: true })
  active: boolean;

  @Column()
  entity_role: 'admin' | 'agency' | 'developer' | 'client';

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  registered_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  last_login_at: Date;

  @OneToOne(() => SessionEntity, (session) => session.user)
  session: SessionEntity;

  @OneToMany(() => NotificationEntity, (notification) => notification.user)
  notifications: NotificationEntity[];

  entity: EntityType;
}

@Injectable()
export class UserRepository extends TransactionalRepository<
  UserEntity<AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity>,
  UserRepository
> {
  constructor(
    @InjectRepository(UserEntity)
    repository: Repository<
      UserEntity<AdminEntity | AgencyEntity | DeveloperEntity | ClientEntity>
    >,
  ) {
    super(UserEntity, repository);
  }

  transactional(entityManager: EntityManager): UserRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new UserRepository(repository),
    );
  }
}
