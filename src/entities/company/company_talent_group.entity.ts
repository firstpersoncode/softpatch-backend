import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { CompanyTalentEntity } from './company_talent.entity';
import { CompanyEntity } from './company.entity';

@Entity({ name: 'company_talent_groups' })
export class CompanyTalentGroupEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToMany(() => CompanyTalentEntity, (talent) => talent.group)
  talents: CompanyTalentEntity[];

  @ManyToOne(() => CompanyEntity, { onDelete: 'CASCADE' })
  company: CompanyEntity;
}

@Injectable()
export class CompanyTalentGroupRepository extends TransactionalRepository<
  CompanyTalentGroupEntity,
  CompanyTalentGroupRepository
> {
  constructor(
    @InjectRepository(CompanyTalentGroupEntity)
    repository: Repository<CompanyTalentGroupEntity>,
  ) {
    super(CompanyTalentGroupEntity, repository);
  }

  transactional(entityManager: EntityManager): CompanyTalentGroupRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyTalentGroupRepository(repository),
    );
  }
}
