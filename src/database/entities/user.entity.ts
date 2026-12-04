import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { UserRole } from '../../common/enums/role.enum';
import { Municipality } from './municipality.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  municipality_id: string | null;

  @ManyToOne(() => Municipality, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'municipality_id' })
  municipality: Municipality | null;

  @Column({
    type: 'varchar',
    length: 30,
    default: UserRole.CIUDADANO,
  })
  role: UserRole;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  password_hash: string;

  @Column({ type: 'varchar', length: 30, default: 'LOCAL' })
  oauth_provider: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  google_id: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  avatar_url: string | null;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
