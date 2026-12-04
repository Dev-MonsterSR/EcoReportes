import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Ticket } from './ticket.entity';
import { User } from './user.entity';

@Entity('ticket_resolutions')
export class TicketResolution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  ticket_id: string;

  @OneToOne(() => Ticket, (ticket) => ticket.resolution, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticket_id' })
  ticket: Ticket;

  @Column({ type: 'uuid' })
  supervisor_id: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supervisor_id' })
  supervisor: User;

  @Column({ type: 'varchar', length: 500 })
  photo_after_url: string;

  @Column({ type: 'double precision' })
  closure_latitude: number;

  @Column({ type: 'double precision' })
  closure_longitude: number;

  /**
   * Coordenada GPS capturada al momento del cierre por el supervisor.
   * PostGIS geometry(Point, 4326).
   */
  @Column({
    type: 'geometry',
    spatialFeatureType: 'Point',
    srid: 4326,
  })
  closure_location: any;

  /**
   * Distancia calculada en metros respecto al reporte original (debe ser < 50m).
   */
  @Column({ type: 'double precision' })
  distance_to_incident_meters: number;

  @Column({ type: 'boolean', default: true })
  checklist_area_cleaned: boolean;

  @Column({ type: 'boolean', default: true })
  checklist_waste_disposed: boolean;

  @Column({ type: 'double precision', nullable: true })
  checklist_truck_weight_kg: number;

  @Column({ type: 'text', nullable: true })
  supervisor_notes: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
