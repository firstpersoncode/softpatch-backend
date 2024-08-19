import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyTestEntity } from './agency_test.entity';

@Entity({ name: 'files' })
export class AgencyTestFileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  storage: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToOne(() => AgencyTestEntity, (test) => test.files)
  test: AgencyTestEntity;
}
