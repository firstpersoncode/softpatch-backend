import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  ManyToOne,
  JoinTable,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { TalentEntity } from './talent.entity';
import { FrameworkEntity } from '../framework.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';

@Entity({ name: 'talent_projects' })
@Index(['talent'])
export class TalentProjectEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  link: string;

  @Column({ nullable: true })
  start_year: string;

  @Column({ nullable: true })
  end_year: string;

  @Column({ default: false })
  is_current: boolean;

  @Column({ nullable: true })
  about: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @Column({
    type: 'jsonb',
    array: false,
    default: () => "'[]'",
    nullable: false,
  })
  custom_frameworks: { name: string }[];

  @ManyToOne(() => TalentEntity, (talent) => talent.projects, {
    onDelete: 'CASCADE',
  })
  talent: TalentEntity;
}

@Injectable()
export class TalentProjectRepository extends TransactionalRepository<
  TalentProjectEntity,
  TalentProjectRepository
> {
  constructor(
    @InjectRepository(TalentProjectEntity)
    repository: Repository<TalentProjectEntity>,
  ) {
    super(TalentProjectEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentProjectRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentProjectRepository(repository),
    );
  }
}
