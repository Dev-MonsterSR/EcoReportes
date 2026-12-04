import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { MunicipalityStatus } from '../../common/enums/ticket-status.enum';

@Entity('municipalities')
export class Municipality {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 6, nullable: true })
  ubigeo: string;

  @Column({ type: 'varchar', length: 100, default: 'La Libertad' })
  department: string;

  @Column({ type: 'varchar', length: 100, default: 'Trujillo' })
  province: string;

  @Column({ type: 'varchar', length: 100, default: '' })
  district: string;

  @Column({ type: 'varchar', length: 30, default: 'DISTRITAL' })
  municipality_type: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: MunicipalityStatus.ACTIVE,
  })
  status: MunicipalityStatus;

  @Column({ type: 'varchar', length: 50, default: 'ENTERPRISE' })
  subscription_plan: string;

  @Column({ type: 'varchar', length: 150 })
  contact_email: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  contact_phone: string;

  /**
   * Polígono geográfico (Geocerca) que delimita la jurisdicción municipal.
   * Tipo PostGIS geometry(Polygon, 4326).
   */
  @Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
  })
  geofence: any;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
