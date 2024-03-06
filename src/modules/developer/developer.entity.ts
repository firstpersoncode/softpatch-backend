import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { UserEntity } from '../user/user.entity';

export class BackgroundField {
  education: string;
  start_year: string;
  end_year: string;
}

export class CertificationField {
  name: string;
  company: string;
  year: string;
}

export class ExperienceField {
  title: string;
  company: string;
  year: string;
}

@Entity({ name: 'developers' })
export class DeveloperEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  age: number;

  @Column()
  country: string;

  @Column()
  years_of_experience: number;

  @Column()
  location: string;

  @Column({ nullable: true })
  visibility?: string;

  @Column({ nullable: true })
  preferences?: string;

  @Column({ nullable: true })
  phonenumber?: string;

  @Column({ nullable: true })
  linkedin?: string;

  @Column({ nullable: true })
  about?: string;

  @Column({
    type: 'jsonb',
    array: false,
    nullable: true,
  })
  backgrounds?: BackgroundField[];

  @Column({
    type: 'jsonb',
    array: false,
    nullable: true,
  })
  certifications?: CertificationField[];

  @Column({
    type: 'jsonb',
    array: false,
    nullable: true,
  })
  experiences?: ExperienceField[];

  @OneToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: UserEntity;
}
