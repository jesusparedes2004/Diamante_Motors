const { Pool } = require(''pg'');

const pool = new Pool({
  host: ''localhost'',
  port: 5432,
  database: ''Diamante Motors'',
  user: ''postgres'',
  password: ''Jpad2004''
});

(async () => {
  try {
    const result = await pool.query(`
      SELECT 
        os.id,
        os.tecnico_asignado,
        t.nombre as tecnico,
        os.tipo_servicio,
        os.estado,
        os.fecha_ingreso,
        os.fecha_entrega_estimada,
        os.tiempo_estimado_horas,
        os.tiempo_real_horas
      FROM orden_servicio os
      LEFT JOIN tecnico t ON os.tecnico_asignado = t.id
      ORDER BY os.id;
    `);
    
    console.log(''=== TODAS LAS ÓRDENES EN LA BASE DE DATOS ==='');
    console.log(''Total de órdenes:'', result.rows.length);
    console.log('''');
    
    result.rows.forEach(row => {
      console.log(`Orden #${row.id}:`);
      console.log(`  Técnico: ${row.tecnico || ''Sin asignar''} (ID: ${row.tecnico_asignado || ''null''})`);
      console.log(`  Tipo: ${row.tipo_servicio}`);
      console.log(`  Estado: ${row.estado}`);
      console.log(`  Fecha ingreso: ${row.fecha_ingreso}`);
      console.log(''---'');
    });
    
    await pool.end();
  } catch (err) {
    console.error(''Error:'', err.message);
    process.exit(1);
  }
})();
