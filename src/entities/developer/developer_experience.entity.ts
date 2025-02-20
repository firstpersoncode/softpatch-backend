import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';

@Entity({ name: 'developer_experiences' })
export class DeveloperExperienceEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  company: string;

  @Column()
  start_year: string;

  @Column()
  end_year: string;

  @Column({ default: false })
  is_current?: boolean;

  @Column({ nullable: true })
  achievement: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.experiences, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}
