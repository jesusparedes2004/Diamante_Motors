const { Pool } = require('pg');

// Usar la conexión de Neon
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_UCcui8h5jkND@ep-winter-glade-be8ok8gc-pooler.c-9.us-east-2.aws.neon.tech/Modelo_ER?sslmode=require',
  ssl: { rejectUnauthorized: false }
});

async function poblarDatos() {
  try {
    console.log('🔧 Creando técnicos en Neon...');

    // Crear técnicos tipo A, B y C
    const tecnicos = [
      { nombre: 'Carlos Hernández', correo: 'carlos.hernandez@diamante.com', tipo: 'A' },
      { nombre: 'María López', correo: 'maria.lopez@diamante.com', tipo: 'B' },
      { nombre: 'Juan Pérez', correo: 'juan.perez@diamante.com', tipo: 'C' },
      { nombre: 'Ana García', correo: 'ana.garcia@diamante.com', tipo: 'B' },
    ];

    const tecnicosCreados = [];
    
    for (const tec of tecnicos) {
      const result = await pool.query(
        `INSERT INTO usuario (nombre, correo, password_hash, rol) 
         VALUES ($1, $2, $3, 'tecnico') 
         ON CONFLICT (correo) DO UPDATE SET nombre = $1
         RETURNING id_usuario, nombre`,
        [tec.nombre, tec.correo, 'hash_temporal_' + Math.random()]
      );
      tecnicosCreados.push(result.rows[0]);
      console.log(`✅ Técnico creado: ${result.rows[0].nombre} (ID: ${result.rows[0].id_usuario})`);
    }

    console.log('\n📋 Asignando técnicos a órdenes existentes...');

    // Obtener órdenes sin asignar
    const ordenesSinAsignar = await pool.query(
      'SELECT id, estado FROM orden_servicio WHERE tecnico_asignado IS NULL'
    );

    console.log(`Total órdenes sin asignar: ${ordenesSinAsignar.rows.length}`);

    // Asignar técnicos aleatoriamente a las órdenes
    let asignadas = 0;
    for (const orden of ordenesSinAsignar.rows) {
      const tecnicoAleatorio = tecnicosCreados[Math.floor(Math.random() * tecnicosCreados.length)];
      
      await pool.query(
        'UPDATE orden_servicio SET tecnico_asignado = $1 WHERE id = $2',
        [tecnicoAleatorio.id_usuario, orden.id]
      );
      
      asignadas++;
    }

    console.log(`✅ ${asignadas} órdenes asignadas a técnicos`);

    // Completar algunas órdenes aleatoriamente
    console.log('\n✅ Completando algunas órdenes...');
    const ordenesParaCompletar = await pool.query(
      `SELECT id FROM orden_servicio 
       WHERE estado IN ('diagnostico', 'reparacion') 
       ORDER BY RANDOM() LIMIT 3`
    );

    for (const orden of ordenesParaCompletar.rows) {
      await pool.query(
        `UPDATE orden_servicio 
         SET estado = 'completada'
         WHERE id = $1`,
        [orden.id]
      );
    }

    console.log(`✅ ${ordenesParaCompletar.rows.length} órdenes completadas`);

    // Mostrar resumen final
    console.log('\n📊 Resumen final:');
    const resumen = await pool.query(`
      SELECT 
        u.nombre,
        COUNT(DISTINCT os.id) as total_ordenes,
        COUNT(DISTINCT CASE WHEN os.estado = 'completada' THEN os.id END) as completadas,
        COUNT(DISTINCT CASE WHEN os.estado IN ('diagnostico', 'reparacion') THEN os.id END) as en_proceso
      FROM usuario u
      LEFT JOIN orden_servicio os ON u.id_usuario = os.tecnico_asignado
      WHERE LOWER(u.rol) = 'tecnico'
      GROUP BY u.nombre
      ORDER BY total_ordenes DESC
    `);

    console.table(resumen.rows);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
    console.log('\n🏁 Script finalizado');
  }
}

poblarDatos();
