import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';

@Entity({ name: 'developer_profiles' })
export class DeveloperProfileEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  age: number;

  @Column({ nullable: true })
  country: string;

  @Column({ nullable: true })
  job_title: string;

  @Column({ nullable: true })
  years_of_experience: number;

  @Column({ nullable: true })
  nationality: string;

  @Column({ nullable: true })
  phonenumber: string;

  @Column({ nullable: true })
  linkedin: string;

  @Column({ nullable: true })
  about: string;

  @Column({ nullable: true })
  setting_status: string;

  @Column({ nullable: true })
  setting_location: string;

  @Column({ nullable: true })
  setting_work_setup: string;

  @Column({ nullable: true })
  setting_employment_status: string;

  @Column({ nullable: true })
  setting_start_work_hours: string;

  @Column({ nullable: true })
  setting_end_work_hours: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  setting_start_work_date: Date;

  @Column({ default: true })
  draft: boolean;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @OneToOne(() => DeveloperEntity, (developer) => developer.profile, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}

// {
// 	"name": "Name",
// 	"age": 17,
// 	"country": "SG",
// 	"years_of_experience": 2,
// 	"location": "SG",
// 	"visibility": "Public",
// 	"preferences": ".",
// 	"phonenumber": "12345678"
// }
