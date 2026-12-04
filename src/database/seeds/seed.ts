import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { PERU_MUNICIPALITIES, generateBoundingPolygonWkt } from './peru-municipalities.data';

dotenv.config();

async function runSeed() {
  console.log('🌱 [EcoReportes Seed] Iniciando proceso de siembra de base de datos PostGIS...');

  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5435', 10),
    username: process.env.DB_USERNAME || 'ecoreportes_user',
    password: process.env.DB_PASSWORD || 'ecoreportes_secret_2026',
    database: process.env.DB_DATABASE || 'ecoreportes_db',
    ssl: process.env.DB_SSL === 'true',
  });

  await dataSource.initialize();
  console.log('🔌 Conexión establecida con PostgreSQL / PostGIS');

  // 1. Ejecutar migraciones SQL
  const migration001 = path.join(__dirname, '../migrations/001_initial_schema.sql');
  if (fs.existsSync(migration001)) {
    console.log('📜 Ejecutando script SQL 001_initial_schema.sql...');
    const sql = fs.readFileSync(migration001, 'utf8');
    await dataSource.query(sql);
  }

  const migration002 = path.join(__dirname, '../migrations/002_add_peru_directory.sql');
  if (fs.existsSync(migration002)) {
    console.log('📜 Ejecutando script SQL 002_add_peru_directory.sql...');
    const sql = fs.readFileSync(migration002, 'utf8');
    await dataSource.query(sql);
  }

  // 2. Cargar masivamente las Municipalidades del Perú con Geocercas PostGIS
  console.log(`🗺️ Importando Directorio Nacional de Municipalidades del Perú (${PERU_MUNICIPALITIES.length} municipios clave)...`);
  for (const m of PERU_MUNICIPALITIES) {
    const polygonWkt = m.customPolygonWkt || generateBoundingPolygonWkt(m.centerLat, m.centerLon);

    const upsertSql = `
      INSERT INTO municipalities (
        name, code, ubigeo, department, province, district,
        municipality_type, status, subscription_plan, contact_email,
        contact_phone, geofence
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, ST_GeomFromText($12, 4326)
      )
      ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        ubigeo = EXCLUDED.ubigeo,
        department = EXCLUDED.department,
        province = EXCLUDED.province,
        district = EXCLUDED.district,
        municipality_type = EXCLUDED.municipality_type,
        status = EXCLUDED.status,
        subscription_plan = EXCLUDED.subscription_plan,
        contact_email = EXCLUDED.contact_email,
        contact_phone = EXCLUDED.contact_phone,
        geofence = EXCLUDED.geofence,
        updated_at = NOW();
    `;

    await dataSource.query(upsertSql, [
      m.name,
      m.code,
      m.ubigeo,
      m.department,
      m.province,
      m.district,
      m.municipality_type,
      m.status,
      m.subscription_plan,
      m.contact_email,
      m.contact_phone,
      polygonWkt,
    ]);
  }
  console.log(`✅ ${PERU_MUNICIPALITIES.length} Municipalidades del Perú sembradas con polígonos PostGIS SRID 4326.`);

  // 3. Asegurar contraseñas con hash bcrypt válido para los 4 roles
  const plainPassword = 'EcoReportes2026!';
  const hashedPassword = await bcrypt.hash(plainPassword, 10);

  console.log(`🔐 Actualizando credenciales demo (Password: "${plainPassword}")...`);
  await dataSource.query(
    `UPDATE users SET password_hash = $1 WHERE email IN (
      'superadmin@ecoreportes.pe',
      'medioambiente@munivictorlarco.gob.pe',
      'supervisor.alfa@segat.gob.pe',
      'juan.perez@gmail.com'
    );`,
    [hashedPassword],
  );

  // Crear usuario institucional para Trujillo si no existe
  const trujilloMuni = await dataSource.query(`SELECT id FROM municipalities WHERE code = 'MUN_TRUJILLO' LIMIT 1;`);
  let trujilloMuniId = trujilloMuni[0]?.id;
  if (trujilloMuniId) {
    await dataSource.query(`
      INSERT INTO users (municipality_id, role, name, email, phone, password_hash, is_active)
      VALUES ($1, 'MUNICIPALIDAD', 'Gerencia de Medio Ambiente - MPT', 'atencion@munitrujillo.gob.pe', '+51 044 484240', $2, true)
      ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, municipality_id = EXCLUDED.municipality_id;
    `, [trujilloMuniId, hashedPassword]);
  }

  const victorLarcoMuni = await dataSource.query(`SELECT id FROM municipalities WHERE code = 'MUN_VICTOR_LARCO' LIMIT 1;`);
  const victorLarcoMuniId = victorLarcoMuni[0]?.id || '22222222-2222-2222-2222-222222222201';

  // 4. Sembrar Cuadrillas Operativas SEGAT con Cuadrantes Poligonales PostGIS
  console.log('🛡️ Sembrando cuadrillas SEGAT con cuadrantes geoespaciales...');
  const supervisorAlfa = await dataSource.query(`SELECT id FROM users WHERE email = 'supervisor.alfa@segat.gob.pe' LIMIT 1;`);
  const supervisorAlfaId = supervisorAlfa[0]?.id || '33333333-3333-3333-3333-333333333302';

  // Cuadrillas Víctor Larco
  await dataSource.query(`
    INSERT INTO segat_squads (id, municipality_id, supervisor_id, name, shift, vehicle_plate, quadrant, is_active)
    VALUES (
      '44444444-4444-4444-4444-444444444401',
      $1, $2,
      'Cuadrilla Alfa - Buenos Aires / Costanera',
      'MAÑANA', 'T1K-892',
      ST_GeomFromText('POLYGON((-79.068 -8.150, -79.062 -8.128, -79.048 -8.132, -79.052 -8.163, -79.068 -8.150))', 4326),
      true
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name, shift = EXCLUDED.shift, vehicle_plate = EXCLUDED.vehicle_plate, quadrant = EXCLUDED.quadrant;
  `, [victorLarcoMuniId, supervisorAlfaId]);

  await dataSource.query(`
    INSERT INTO segat_squads (id, municipality_id, supervisor_id, name, shift, vehicle_plate, quadrant, is_active)
    VALUES (
      '44444444-4444-4444-4444-444444444402',
      $1, $2,
      'Cuadrilla Beta - Vista Alegre / Santa Edelmira',
      'TARDE', 'T2M-451',
      ST_GeomFromText('POLYGON((-79.048 -8.132, -79.043 -8.125, -79.030 -8.136, -79.032 -8.155, -79.052 -8.163, -79.048 -8.132))', 4326),
      true
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name, shift = EXCLUDED.shift, vehicle_plate = EXCLUDED.vehicle_plate, quadrant = EXCLUDED.quadrant;
  `, [victorLarcoMuniId, supervisorAlfaId]);

  await dataSource.query(`
    INSERT INTO segat_squads (id, municipality_id, supervisor_id, name, shift, vehicle_plate, quadrant, is_active)
    VALUES (
      '44444444-4444-4444-4444-444444444403',
      $1, $2,
      'Cuadrilla Gamma - Guardia Nocturna Huamán',
      'NOCHE', 'T3P-109',
      ST_GeomFromText('POLYGON((-79.060 -8.140, -79.035 -8.130, -79.032 -8.150, -79.055 -8.158, -79.060 -8.140))', 4326),
      true
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name, shift = EXCLUDED.shift, vehicle_plate = EXCLUDED.vehicle_plate, quadrant = EXCLUDED.quadrant;
  `, [victorLarcoMuniId, supervisorAlfaId]);

  // Cuadrillas Trujillo Provincial
  if (trujilloMuniId) {
    await dataSource.query(`
      INSERT INTO segat_squads (id, municipality_id, supervisor_id, name, shift, vehicle_plate, quadrant, is_active)
      VALUES (
        '55555555-5555-5555-5555-555555555501',
        $1, $2,
        'Cuadrilla Centro Histórico / El Recreo',
        'MAÑANA', 'EAB-201',
        ST_GeomFromText('POLYGON((-79.035 -8.118, -79.032 -8.105, -79.020 -8.106, -79.022 -8.122, -79.035 -8.118))', 4326),
        true
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, shift = EXCLUDED.shift, vehicle_plate = EXCLUDED.vehicle_plate, quadrant = EXCLUDED.quadrant;
    `, [trujilloMuniId, supervisorAlfaId]);

    await dataSource.query(`
      INSERT INTO segat_squads (id, municipality_id, supervisor_id, name, shift, vehicle_plate, quadrant, is_active)
      VALUES (
        '55555555-5555-5555-5555-555555555502',
        $1, $2,
        'Cuadrilla Norte - Mansiche / Las Quintanas',
        'TARDE', 'EAB-202',
        ST_GeomFromText('POLYGON((-79.043 -8.108, -79.042 -8.098, -79.020 -8.094, -79.020 -8.106, -79.043 -8.108))', 4326),
        true
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, shift = EXCLUDED.shift, vehicle_plate = EXCLUDED.vehicle_plate, quadrant = EXCLUDED.quadrant;
    `, [trujilloMuniId, supervisorAlfaId]);
  }

  // 5. Sembrar 16 Tickets Realistas y Variados con Coordenadas PostGIS y Resoluciones Antifraude
  console.log('📦 Sembrando 16 tickets realistas distribuidos entre Víctor Larco y Trujillo...');
  
  const sampleTickets = [
    // Víctor Larco (8 tickets)
    {
      id: 'a1111111-1111-1111-1111-111111111101',
      number: 'ECO-2026-VL001',
      muniId: victorLarcoMuniId,
      squadId: '44444444-4444-4444-4444-444444444401',
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'RESOLVED',
      priority: 'HIGH',
      lat: -8.13845,
      lon: -79.04123,
      addr: 'Av. Larco 1250 frente a Parque Santa Edelmira',
      desc: 'Bolsas rotas de basura y desperdicios esparcidos en la acera.',
      rating: 5,
      feedback: 'Excelente y rápida limpieza del SEGAT. Quedó totalmente impecable.',
      resolved: true,
      cLat: -8.13850,
      cLon: -79.04125,
      dist: 6.0,
      weight: 380.0,
      notes: 'Limpieza y desinfección completada con cuadrilla Alfa.',
    },
    {
      id: 'a1111111-1111-1111-1111-111111111102',
      number: 'ECO-2026-VL002',
      muniId: victorLarcoMuniId,
      squadId: '44444444-4444-4444-4444-444444444401',
      catId: '11111111-1111-1111-1111-111111111102',
      status: 'RESOLVED',
      priority: 'CRITICAL',
      lat: -8.14620,
      lon: -79.05850,
      addr: 'Malecón Colón cdra 3, Buenos Aires Sur',
      desc: 'Desmonte y escombros de construcción arrojados en zona costera.',
      rating: 5,
      feedback: 'Retiraron todo el desmonte muy temprano. Gran labor vecinal.',
      resolved: true,
      cLat: -8.14625,
      cLon: -79.05855,
      dist: 7.8,
      weight: 620.0,
      notes: 'Desmonte retirado con apoyo de minicargador y camión T1K-892.',
    },
    {
      id: 'a1111111-1111-1111-1111-111111111103',
      number: 'ECO-2026-VL003',
      muniId: victorLarcoMuniId,
      squadId: '44444444-4444-4444-4444-444444444402',
      catId: '11111111-1111-1111-1111-111111111105',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      lat: -8.13410,
      lon: -79.03920,
      addr: 'Calle Los Pinos frente al Colegio San José Obrero',
      desc: 'Contenedor público colapsado por desechos de fin de semana.',
      rating: 4,
      feedback: 'Buen trabajo, aunque tardaron un poco en llegar.',
      resolved: true,
      cLat: -8.13415,
      cLon: -79.03922,
      dist: 6.5,
      weight: 240.0,
      notes: 'Vaciado y lavado a presión de contenedor municipal.',
    },
    {
      id: 'a1111111-1111-1111-1111-111111111104',
      number: 'ECO-2026-VL004',
      muniId: victorLarcoMuniId,
      squadId: '44444444-4444-4444-4444-444444444401',
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      lat: -8.14150,
      lon: -79.04520,
      addr: 'Av. Manuel Seoane con Calle Libertad, Vista Alegre',
      desc: 'Bolsas de residuos orgánicos esparcidas cerca al mercado.',
      resolved: false,
    },
    {
      id: 'a1111111-1111-1111-1111-111111111105',
      number: 'ECO-2026-VL005',
      muniId: victorLarcoMuniId,
      squadId: '44444444-4444-4444-4444-444444444402',
      catId: '11111111-1111-1111-1111-111111111102',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      lat: -8.13280,
      lon: -79.03550,
      addr: 'Parque California cruce con Los Cedros',
      desc: 'Restos de poda y ramas secas acumuladas en berma central.',
      resolved: false,
    },
    {
      id: 'a1111111-1111-1111-1111-111111111106',
      number: 'ECO-2026-VL006',
      muniId: victorLarcoMuniId,
      squadId: '44444444-4444-4444-4444-444444444401',
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      lat: -8.14880,
      lon: -79.05120,
      addr: 'Vía de Evitamiento frente al Paseo de Aguas',
      desc: 'Acumulación de desperdicios en límite con Buenos Aires.',
      resolved: false,
    },
    {
      id: 'a1111111-1111-1111-1111-111111111107',
      number: 'ECO-2026-VL007',
      muniId: victorLarcoMuniId,
      squadId: null,
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'RECEIVED',
      priority: 'LOW',
      lat: -8.14410,
      lon: -79.04330,
      addr: 'Jr. San Martín cdra 5, Huamán Histórico',
      desc: 'Bolsas de basura fuera del horario de recojo.',
      resolved: false,
    },
    {
      id: 'a1111111-1111-1111-1111-111111111108',
      number: 'ECO-2026-VL008',
      muniId: victorLarcoMuniId,
      squadId: null,
      catId: '11111111-1111-1111-1111-111111111104',
      status: 'RECEIVED',
      priority: 'CRITICAL',
      lat: -8.13980,
      lon: -79.04890,
      addr: 'Av. Bolivia cerca al Polideportivo Vista Alegre',
      desc: 'Quema clandestina de basura plástica con humo tóxico.',
      resolved: false,
    },

    // Trujillo Provincial (8 tickets)
    {
      id: 'b2222222-2222-2222-2222-222222222201',
      number: 'ECO-2026-TRU001',
      muniId: trujilloMuniId,
      squadId: '55555555-5555-5555-5555-555555555501',
      catId: '11111111-1111-1111-1111-111111111105',
      status: 'RESOLVED',
      priority: 'HIGH',
      lat: -8.11180,
      lon: -79.02870,
      addr: 'Jr. Pizarro cdra 6 frente a Plaza Mayor de Trujillo',
      desc: 'Papeleras peatonales rebasadas de basura turística.',
      rating: 5,
      feedback: 'El centro histórico quedó impecable. Rápida acción.',
      resolved: true,
      cLat: -8.11185,
      cLon: -79.02872,
      dist: 6.2,
      weight: 190.0,
      notes: 'Limpieza total y lavado de papeleras coloniales.',
    },
    {
      id: 'b2222222-2222-2222-2222-222222222202',
      number: 'ECO-2026-TRU002',
      muniId: trujilloMuniId,
      squadId: '55555555-5555-5555-5555-555555555501',
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'RESOLVED',
      priority: 'CRITICAL',
      lat: -8.10650,
      lon: -79.02250,
      addr: 'Av. España cdra 18 frente a Ex Estación de Ferrocarril',
      desc: 'Residuos comerciales acumulados tras feria ambulatoria.',
      rating: 4,
      feedback: 'Buen recojo con el camión compactador nocturno.',
      resolved: true,
      cLat: -8.10655,
      cLon: -79.02253,
      dist: 6.4,
      weight: 540.0,
      notes: 'Operativo conjunto con camión compactador EAB-201.',
    },
    {
      id: 'b2222222-2222-2222-2222-222222222203',
      number: 'ECO-2026-TRU003',
      muniId: trujilloMuniId,
      squadId: '55555555-5555-5555-5555-555555555502',
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'RESOLVED',
      priority: 'HIGH',
      lat: -8.10220,
      lon: -79.03650,
      addr: 'Av. Mansiche frente al Hospital Regional Docente',
      desc: 'Desechos de comida y envolturas en berma de hospital.',
      rating: 5,
      feedback: 'Zona sensible despejada rápidamente.',
      resolved: true,
      cLat: -8.10224,
      cLon: -79.03654,
      dist: 6.0,
      weight: 310.0,
      notes: 'Desinfección biológica preventiva alrededor del hospital.',
    },
    {
      id: 'b2222222-2222-2222-2222-222222222204',
      number: 'ECO-2026-TRU004',
      muniId: trujilloMuniId,
      squadId: '55555555-5555-5555-5555-555555555501',
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      lat: -8.11420,
      lon: -79.02680,
      addr: 'Mercado Central, Jr. Ayacucho con Jr. Gamarra',
      desc: 'Restos de verduras y cartones en la pista comercial.',
      resolved: false,
    },
    {
      id: 'b2222222-2222-2222-2222-222222222205',
      number: 'ECO-2026-TRU005',
      muniId: trujilloMuniId,
      squadId: '55555555-5555-5555-5555-555555555502',
      catId: '11111111-1111-1111-1111-111111111102',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      lat: -8.09950,
      lon: -79.03100,
      addr: 'Urb. Las Quintanas, Parque Los Filósofos',
      desc: 'Escombros de albañilería abandonados en parque.',
      resolved: false,
    },
    {
      id: 'b2222222-2222-2222-2222-222222222206',
      number: 'ECO-2026-TRU006',
      muniId: trujilloMuniId,
      squadId: '55555555-5555-5555-5555-555555555501',
      catId: '11111111-1111-1111-1111-111111111105',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      lat: -8.11890,
      lon: -79.01820,
      addr: 'Av. América Sur frente al Mercado Zonal Palermo (Mayorista)',
      desc: 'Contenedor saturado con moscas y malos olores.',
      resolved: false,
    },
    {
      id: 'b2222222-2222-2222-2222-222222222207',
      number: 'ECO-2026-TRU007',
      muniId: trujilloMuniId,
      squadId: null,
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'RECEIVED',
      priority: 'MEDIUM',
      lat: -8.11650,
      lon: -79.02280,
      addr: 'Av. Los Incas con Jr. Atahualpa, Barrio Chicago',
      desc: 'Basura acumulada en esquina comercial.',
      resolved: false,
    },
    {
      id: 'b2222222-2222-2222-2222-222222222208',
      number: 'ECO-2026-TRU008',
      muniId: trujilloMuniId,
      squadId: null,
      catId: '11111111-1111-1111-1111-111111111101',
      status: 'RECEIVED',
      priority: 'LOW',
      lat: -8.11850,
      lon: -79.02980,
      addr: 'Urb. El Recreo, Parque Alipio Ponce',
      desc: 'Bolsas de basura colocadas en césped del parque.',
      resolved: false,
    },
  ];

  for (const t of sampleTickets) {
    if (!t.muniId) continue;

    const insertTicketSql = `
      INSERT INTO tickets (
        id, ticket_number, municipality_id, squad_id, category_id,
        status, priority, latitude, longitude, location,
        address_reference, description, photo_before_url,
        citizen_rating, citizen_feedback, created_at, resolved_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, ST_SetSRID(ST_MakePoint($9, $8), 4326),
        $10, $11, $12,
        $13, $14, NOW() - INTERVAL '1 day', CASE WHEN $6::varchar = 'RESOLVED' THEN NOW() - INTERVAL '2 hours' ELSE NULL END
      )
      ON CONFLICT (ticket_number) DO UPDATE SET
        municipality_id = EXCLUDED.municipality_id,
        squad_id = EXCLUDED.squad_id,
        status = EXCLUDED.status,
        priority = EXCLUDED.priority,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        location = EXCLUDED.location,
        address_reference = EXCLUDED.address_reference,
        citizen_rating = EXCLUDED.citizen_rating,
        citizen_feedback = EXCLUDED.citizen_feedback,
        resolved_at = EXCLUDED.resolved_at;
    `;

    await dataSource.query(insertTicketSql, [
      t.id,
      t.number,
      t.muniId,
      t.squadId,
      t.catId,
      t.status,
      t.priority,
      t.lat,
      t.lon,
      t.addr,
      t.desc,
      'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop',
      t.rating || null,
      t.feedback || null,
    ]);

    // Si es resuelto, insertar ticket_resolutions
    if (t.resolved && t.cLat && t.cLon) {
      await dataSource.query(`
        INSERT INTO ticket_resolutions (
          ticket_id, supervisor_id, photo_after_url,
          closure_latitude, closure_longitude, closure_location,
          distance_to_incident_meters, checklist_area_cleaned,
          checklist_waste_disposed, checklist_truck_weight_kg, supervisor_notes
        ) VALUES (
          $1, $2, $3,
          $4, $5, ST_SetSRID(ST_MakePoint($5, $4), 4326),
          $6, true, true, $7, $8
        )
        ON CONFLICT (ticket_id) DO UPDATE SET
          photo_after_url = EXCLUDED.photo_after_url,
          distance_to_incident_meters = EXCLUDED.distance_to_incident_meters,
          checklist_truck_weight_kg = EXCLUDED.checklist_truck_weight_kg,
          supervisor_notes = EXCLUDED.supervisor_notes;
      `, [
        t.id,
        supervisorAlfaId,
        'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&auto=format&fit=crop',
        t.cLat,
        t.cLon,
        t.dist || 8.5,
        t.weight || 350.0,
        t.notes || 'Limpieza culminada y verificada antifraude.',
      ]);
    }
  }
  console.log('✅ 16 Tickets realistas y resoluciones antifraude sembrados.');

  console.log('=======================================================');
  console.log('✅ Base de datos sembrada con éxito:');
  console.log('   - 1. SUPER_ADMIN:   superadmin@ecoreportes.pe / EcoReportes2026!');
  console.log('   - 2. MUNICIPALIDAD: medioambiente@munivictorlarco.gob.pe / EcoReportes2026!');
  console.log('   - 2b.MUNICIPALIDAD: atencion@munitrujillo.gob.pe / EcoReportes2026!');
  console.log('   - 3. SEGAT:         supervisor.alfa@segat.gob.pe / EcoReportes2026!');
  console.log('   - 4. CIUDADANO:     juan.perez@gmail.com / EcoReportes2026!');
  console.log('=======================================================');

  await dataSource.destroy();
}

runSeed().catch((err) => {
  console.error('❌ Error ejecutando seed:', err);
  process.exit(1);
});
