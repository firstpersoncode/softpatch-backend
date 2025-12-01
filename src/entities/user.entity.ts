import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  OneToMany,
  UpdateDateColumn,
} from 'typeorm';
import { SessionEntity } from './session.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { NotificationEntity } from './notification.entity';
import { TalentEntity } from './talent/talent.entity';
import { RecruiterEntity } from './recruiter/recruiter.entity';

@Entity({ name: 'users' })
export class UserEntity<EntityType = any> {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  username: string;

  @Column({ nullable: true, unique: true })
  email: string;

  @Column({ nullable: true })
  password: string;

  @Column({ nullable: true })
  phonenumber: string;

  @Column({ default: true })
  active: boolean;

  @Column({ default: false })
  email_verified: boolean;

  @Column()
  entity_role:
    | 'admin'
    | 'agency'
    | 'developer'
    | 'talent'
    | 'recruiter'
    | 'client';

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  registered_at: Date;

  @Column({ type: 'timestamp with time zone', nullable: true })
  last_login_at: Date;

  @OneToOne(() => SessionEntity, (session) => session.user)
  session: SessionEntity;

  @OneToMany(() => NotificationEntity, (notification) => notification.user)
  notifications: NotificationEntity[];

  @OneToOne(() => TalentEntity, (talent) => talent.user, { nullable: true })
  talent: TalentEntity;

  @OneToOne(() => RecruiterEntity, (recruiter) => recruiter.user, {
    nullable: true,
  })
  recruiter: RecruiterEntity;

  entity: EntityType;
}

@Injectable()
export class UserRepository extends TransactionalRepository<
  UserEntity<any>,
  UserRepository
> {
  constructor(
    @InjectRepository(UserEntity)
    repository: Repository<UserEntity<any>>,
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
