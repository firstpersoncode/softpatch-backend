import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
  ManyToOne,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { CompanyTalentGroupEntity } from './company_talent_group.entity';
import { CompanyEntity } from './company.entity';

@Entity({ name: 'company_talent_group_labels' })
export class CompanyTalentGroupLabelEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => CompanyTalentGroupEntity, (group) => group.labels)
  groups: CompanyTalentGroupEntity[];

  @ManyToOne(() => CompanyEntity, { onDelete: 'CASCADE' })
  company: CompanyEntity;
}

@Injectable()
export class CompanyTalentGroupLabelRepository extends TransactionalRepository<
  CompanyTalentGroupLabelEntity,
  CompanyTalentGroupLabelRepository
> {
  constructor(
    @InjectRepository(CompanyTalentGroupLabelEntity)
    repository: Repository<CompanyTalentGroupLabelEntity>,
  ) {
    super(CompanyTalentGroupLabelEntity, repository);
  }

  transactional(
    entityManager: EntityManager,
  ): CompanyTalentGroupLabelRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyTalentGroupLabelRepository(repository),
    );
  }
}
