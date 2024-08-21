import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyTestEntity } from './agency_test.entity';

@Entity({ name: 'agency_test_files' })
export class AgencyTestFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyTestEntity, (test) => test.files, {
    onDelete: 'CASCADE',
  })
  test: AgencyTestEntity;
}
