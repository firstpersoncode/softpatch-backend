import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { DeveloperEntity } from './developer.entity';

@Entity({ name: 'developer_certifications' })
export class DeveloperCertificationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  company: string;

  @Column()
  year: string;

  @ManyToOne(() => DeveloperEntity, (developer) => developer.certifications, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}
