import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { CompanyMemberEntity } from './company_member.entity';

@Entity({ name: 'companies' })
export class CompanyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  type: string;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  website: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  country: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToMany(() => CompanyMemberEntity, (member) => member.company)
  members: CompanyMemberEntity[];
}

@Injectable()
export class CompanyRepository extends TransactionalRepository<
  CompanyEntity,
  CompanyRepository
> {
  constructor(
    @InjectRepository(CompanyEntity)
    repository: Repository<CompanyEntity>,
  ) {
    super(CompanyEntity, repository);
  }

  transactional(entityManager: EntityManager): CompanyRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new CompanyRepository(repository),
    );
  }
}
