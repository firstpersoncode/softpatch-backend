import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Column,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { CompanyEntity } from './company.entity';
import { UserEntity } from '../user.entity';

@Entity({ name: 'company_invitations' })
export class CompanyInvitationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 'member' })
  role: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => CompanyEntity, {
    onDelete: 'CASCADE',
  })
  company: CompanyEntity;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  sender: UserEntity;

  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  recipient: UserEntity;
}

@Injectable()
export class CompanyInvitationRepository extends TransactionalRepository<
  CompanyInvitationEntity,
  CompanyInvitationRepository
> {
  constructor(
    @InjectRepository(CompanyInvitationEntity)
    repository: Repository<CompanyInvitationEntity>,
  ) {
    super(CompanyInvitationEntity, repository);
  }

  transactional(entityManager: EntityManager): CompanyInvitationRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyInvitationRepository(repository),
    );
  }
}
