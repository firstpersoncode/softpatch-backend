import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';

@Entity({ name: 'developer_educations' })
export class DeveloperEducationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  degree: string;

  @Column()
  name: string;

  @Column()
  start_year: string;

  @Column()
  end_year: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.educations, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}
