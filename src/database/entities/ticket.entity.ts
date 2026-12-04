import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Municipality } from './municipality.entity';
import { SegatSquad } from './segat-squad.entity';
import { Category } from './category.entity';
import { User } from './user.entity';
import { TicketResolution } from './ticket-resolution.entity';
import { TicketStatusLog } from './ticket-status-log.entity';
import { TicketPriority, TicketStatus } from '../../common/enums/ticket-status.enum';

@Entity('tickets')
export class Ticket {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  ticket_number: string;

  @Column({ type: 'uuid' })
  municipality_id: string;

  @ManyToOne(() => Municipality, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'municipality_id' })
  municipality: Municipality;

  @Column({ type: 'uuid', nullable: true })
  squad_id: string | null;

  @ManyToOne(() => SegatSquad, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'squad_id' })
  squad: SegatSquad | null;

  @Column({ type: 'uuid' })
  category_id: string;

  @ManyToOne(() => Category, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Column({ type: 'uuid', nullable: true })
  citizen_id: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'citizen_id' })
  citizen: User | null;

  @Column({ type: 'boolean', default: false })
  is_anonymous: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  citizen_phone_hash: string | null;

  @Column({
    type: 'varchar',
    length: 30,
    default: TicketStatus.RECEIVED,
  })
  status: TicketStatus;

  @Column({
    type: 'varchar',
    length: 20,
    default: TicketPriority.MEDIUM,
  })
  priority: TicketPriority;

  /**
   * Ubicación espacial precisa del reporte.
   * PostGIS geometry(Point, 4326).
   */
  @Column({
    type: 'geometry',
    spatialFeatureType: 'Point',
    srid: 4326,
  })
  location: any;

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @Column({ type: 'text', nullable: true })
  address_reference: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 500 })
  photo_before_url: string;

  @Column({ type: 'integer', nullable: true })
  citizen_rating: number | null;

  @Column({ type: 'text', nullable: true })
  citizen_feedback: string | null;

  @OneToOne(() => TicketResolution, (res) => res.ticket)
  resolution: TicketResolution;

  @OneToMany(() => TicketStatusLog, (log) => log.ticket)
  status_logs: TicketStatusLog[];

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  resolved_at: Date | null;
}
