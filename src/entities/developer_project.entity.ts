import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  ManyToOne,
  JoinTable,
  CreateDateColumn,
} from 'typeorm';
import { DeveloperEntity } from './developer.entity';
import { FrameworkEntity } from './framework.entity';

@Entity({ name: 'developer_projects' })
export class DeveloperProjectEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at: Date;

  @ManyToMany(() => FrameworkEntity)
  @JoinTable()
  frameworks: FrameworkEntity[];

  @ManyToOne(() => DeveloperEntity, (developer) => developer.projects, {
    onDelete: 'CASCADE',
  })
  developer: DeveloperEntity;
}
