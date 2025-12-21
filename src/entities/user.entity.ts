import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  UpdateDateColumn,
} from 'typeorm';
import { SessionEntity } from './session.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { TalentEntity } from './talent/talent.entity';
import { RecruiterEntity } from './recruiter/recruiter.entity';

@Entity({ name: 'users' })
export class UserEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true, unique: true })
  email: string;

  @Column({ nullable: true, select: false })
  password: string;

  @Column({ nullable: true })
  phonenumber: string;

  @Column({ default: true })
  active: boolean;

  @Column({ default: false })
  email_verified: boolean;

  @Column({ default: false })
  invited: boolean;

  @Column()
  entity_role: string;

  @Column({ nullable: true })
  github_url: string;

  @Column({ nullable: true })
  github_username: string;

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

  @OneToOne(() => TalentEntity, (talent) => talent.user, { nullable: true })
  talent: TalentEntity;

  @OneToOne(() => RecruiterEntity, (recruiter) => recruiter.user, {
    nullable: true,
  })
  recruiter: RecruiterEntity;
}

@Injectable()
export class UserRepository extends TransactionalRepository<
  UserEntity,
  UserRepository
> {
  constructor(
    @InjectRepository(UserEntity)
    repository: Repository<UserEntity>,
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
