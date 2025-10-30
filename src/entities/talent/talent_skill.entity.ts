import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TalentEntity } from './talent.entity';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { TransactionalRepository } from 'src/services/transactional-repository.service';
import { FrameworkEntity } from '../framework.entity';

@Entity({ name: 'talent_skills' })
export class TalentSkillEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: 0 })
  score: number;

  @Column({ default: 0 })
  self_score: number;

  @Column({ default: false })
  verified: boolean;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone', nullable: true })
  updated_at: Date;

  @OneToOne(() => FrameworkEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  framework: FrameworkEntity;

  @ManyToOne(() => TalentEntity, (talent) => talent.skills, {
    onDelete: 'CASCADE',
  })
  talent: TalentEntity;
}

@Injectable()
export class TalentSkillRepository extends TransactionalRepository<
  TalentSkillEntity,
  TalentSkillRepository
> {
  constructor(
    @InjectRepository(TalentSkillEntity)
    repository: Repository<TalentSkillEntity>,
  ) {
    super(TalentSkillEntity, repository);
  }

  transactional(entityManager: EntityManager): TalentSkillRepository {
    return this.fromEntityManager(
      entityManager,
      (repository) => new TalentSkillRepository(repository),
    );
  }
}
