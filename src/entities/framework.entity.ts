import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'frameworks' })
export class FrameworkEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;
}
