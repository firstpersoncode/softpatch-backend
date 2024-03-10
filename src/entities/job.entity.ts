import { Entity, PrimaryGeneratedColumn, Column, OneToOne } from 'typeorm';
import { FileEntity } from './file.entity';

@Entity({ name: 'jobs' })
export class JobEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column()
  salary_range: string;

  @Column()
  years_of_experience: number;

  @Column()
  status: string;

  @OneToOne(() => FileEntity)
  file: FileEntity;
}
