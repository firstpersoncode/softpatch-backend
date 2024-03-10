import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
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
  year: string;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.experiences, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}
