import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';
import { CategoryEntity } from '../category.entity';
import { AgencyTestFileEntity } from './agency_test-file.entity';

@Entity({ name: 'agency_tests' })
export class AgencyTestEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  link?: string;

  @Column({ nullable: true })
  duration_minutes?: number;

  @Column({ nullable: true })
  duration_hours?: number;

  @Column({ nullable: true })
  duration_days?: number;

  @Column({ nullable: true })
  passing_score?: string;

  @Column({ default: 'active' })
  status: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => CategoryEntity)
  category: CategoryEntity;

  @ManyToOne(() => AgencyEntity, (agency) => agency.tests, {
    onDelete: 'CASCADE',
  })
  agency: AgencyEntity;

  @OneToMany(() => AgencyTestFileEntity, (file) => file.test)
  files: AgencyTestFileEntity[];
}
