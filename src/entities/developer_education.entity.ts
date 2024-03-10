import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { DeveloperEntity } from './developer.entity';

@Entity({ name: 'developer_educations' })
export class DeveloperEducationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  start_year: string;

  @Column()
  end_year: string;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.educations, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}
