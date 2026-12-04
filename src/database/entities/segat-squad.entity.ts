import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Municipality } from './municipality.entity';
import { User } from './user.entity';
import { SquadShift } from '../../common/enums/ticket-status.enum';

@Entity('segat_squads')
export class SegatSquad {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  municipality_id: string;

  @ManyToOne(() => Municipality, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'municipality_id' })
  municipality: Municipality;

  @Column({ type: 'uuid', nullable: true })
  supervisor_id: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'supervisor_id' })
  supervisor: User | null;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({
    type: 'varchar',
    length: 50,
    default: SquadShift.MANANA,
  })
  shift: SquadShift;

  @Column({ type: 'varchar', length: 20, nullable: true })
  vehicle_plate: string;

  /**
   * Polígono geográfico asignado a la cuadrilla (Cuadrante / Zona de patrullaje)
   * PostGIS geometry(Polygon, 4326)
   */
  @Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
    nullable: true,
  })
  quadrant: any;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
