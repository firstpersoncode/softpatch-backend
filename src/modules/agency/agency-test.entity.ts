import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { AgencyEntity } from './agency.entity';

@Entity({ name: 'agency_tests' })
export class AgencyTestEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  skilltest_title: string;

  @Column()
  category: string;

  @Column()
  test_link: string;

  @Column()
  assigned_developer: string;

  @Column()
  status: string;

  @ManyToOne(() => AgencyEntity, (agency) => agency.developers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  agency: AgencyEntity;
}
