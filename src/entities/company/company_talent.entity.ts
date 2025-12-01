import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { TalentEntity } from '../talent/talent.entity';
import { CompanyTalentGroupEntity } from './company_talent_group.entity';

@Entity({ name: 'company_talents' })
export class CompanyTalentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TalentEntity, { onDelete: 'CASCADE' })
  talent: TalentEntity;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => CompanyTalentGroupEntity, (group) => group.talents, {
    onDelete: 'CASCADE',
  })
  group: CompanyTalentGroupEntity;
}

@Injectable()
export class CompanyTalentRepository extends TransactionalRepository<
  CompanyTalentEntity,
  CompanyTalentRepository
> {
  constructor(
    @InjectRepository(CompanyTalentEntity)
    repository: Repository<CompanyTalentEntity>,
  ) {
    super(CompanyTalentEntity, repository);
  }

  transactional(entityManager: EntityManager): CompanyTalentRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyTalentRepository(repository),
    );
  }
}
