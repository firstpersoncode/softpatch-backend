import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  ManyToMany,
  JoinTable,
  Index,
} from 'typeorm';
import { TalentEntity } from './talent.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';

@Entity({ name: 'talent_experiences' })
@Index(['talent'])
export class TalentExperienceEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  company: string;

  @Column({ nullable: true })
  start_year: string;

  @Column({ nullable: true })
  end_year: string;

  @Column({ default: false })
  is_current: boolean;

  @Column({ nullable: true })
  achievement: string;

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

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => TalentEntity, (talent) => talent.experiences, {
    onDelete: 'CASCADE',
  })
  talent: TalentEntity;
}

@Injectable()
export class TalentExperienceRepository extends TransactionalRepository<
  TalentExperienceEntity,
  TalentExperienceRepository
> {
  constructor(
    @InjectRepository(TalentExperienceEntity)
    repository: Repository<TalentExperienceEntity>,
  ) {
    super(TalentExperienceEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentExperienceRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentExperienceRepository(repository),
    );
  }
}
