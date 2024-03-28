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

  @Column()
  name: string;

  @Column()
  age: number;

  @Column()
  country: string;

  @Column()
  job_title: string;

  @Column()
  years_of_experience: number;

  @Column()
  nationality: string;

  @Column({ nullable: true })
  visibility: string;

  @Column({ nullable: true })
  preferences: string;

  @Column({ nullable: true })
  phonenumber: string;

  @Column({ nullable: true })
  linkedin: string;

  @Column({ nullable: true })
  about: string;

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
