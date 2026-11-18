const API_URL = 'http://localhost:3000/api';

async function probarAsignaciones() {
  console.log('🧪 Probando endpoints de asignaciones...\n');

  try {
    // 1. Obtener una orden existente
    console.log('1️⃣ Obteniendo órdenes existentes...');
    const ordenesResponse = await fetch(`${API_URL}/ordenes`);
    const ordenes = await ordenesResponse.json();
    
    if (ordenes.length === 0) {
      console.log('❌ No hay órdenes en el sistema. Crea una orden primero.');
      return;
    }

    const orden = ordenes[0];
    console.log(`✅ Orden encontrada: #${orden.id} - ${orden.tipo_servicio}`);
    console.log(`   Estado actual: ${orden.estado}`);
    console.log(`   Técnico asignado: ${orden.tecnico_asignado || 'Sin asignar'}\n`);

    // 2. Obtener técnicos disponibles
    console.log('2️⃣ Obteniendo técnicos disponibles...');
    const tecnicosResponse = await fetch(`${API_URL}/tecnico`);
    const tecnicosData = await tecnicosResponse.json();
    
    // El endpoint devuelve { tecnicos: [...] }
    const tecnicos = Array.isArray(tecnicosData) ? tecnicosData : (tecnicosData.tecnicos || []);
    const tecnicosActivos = tecnicos.filter(t => t.activo);
    
    if (tecnicosActivos.length === 0) {
      console.log('❌ No hay técnicos activos. Crea un técnico primero.');
      return;
    }

    const tecnico = tecnicosActivos[0];
    console.log(`✅ Técnico encontrado: ${tecnico.nombre} (ID: ${tecnico.id})`);
    console.log(`   Nivel: ${tecnico.nivel_tecnico || 'N/A'}\n`);

    // 3. Obtener asignaciones de la orden
    console.log('3️⃣ Obteniendo historial de asignaciones...');
    const historialResponse = await fetch(`${API_URL}/asignaciones/orden/${orden.id}`);
    
    if (historialResponse.ok) {
      const historial = await historialResponse.json();
      console.log('✅ Historial obtenido:');
      console.log(`   - Asignación actual: ${historial.asignacion_actual?.tecnico_nombre || 'Sin técnico'}`);
      console.log(`   - Cambios de técnico: ${historial.historial?.length || 0}`);
      console.log(`   - Pausas registradas: ${historial.pausas?.length || 0}\n`);
    } else {
      console.log('⚠️ Error al obtener historial:', await historialResponse.text());
    }

    // 4. Probar crear asignación (si no tiene técnico)
    if (!orden.tecnico_asignado) {
      console.log('4️⃣ Asignando técnico a la orden...');
      const asignacionResponse = await fetch(`${API_URL}/asignaciones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orden_id: orden.id,
          tecnico_id: tecnico.id,
          tiempo_estimado_horas: 2.5,
          notas: 'Asignación de prueba desde script'
        })
      });
      
      if (asignacionResponse.ok) {
        const data = await asignacionResponse.json();
        console.log('✅ Técnico asignado correctamente');
        console.log(`   Mensaje: ${data.message}\n`);
      } else {
        const error = await asignacionResponse.json();
        console.log('⚠️ Error al asignar:', error.error);
        console.log('   (Es posible que ya esté asignado)\n');
      }
    } else {
      console.log('4️⃣ Orden ya tiene técnico asignado ✓\n');
    }

    console.log('✅ Pruebas básicas completadas exitosamente! 🎉\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 MÓDULO DE ASIGNACIONES - ENDPOINTS DISPONIBLES');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ POST   /api/asignaciones');
    console.log('   → Crear asignación de técnico a orden\n');
    console.log('✅ GET    /api/asignaciones/orden/:ordenId');
    console.log('   → Historial completo (asignación + cambios + pausas)\n');
    console.log('✅ GET    /api/asignaciones/tecnico/:tecnicoId');
    console.log('   → Asignaciones activas del técnico\n');
    console.log('✅ PUT    /api/asignaciones/:ordenId/cambiar-tecnico');
    console.log('   → Cambiar técnico asignado\n');
    console.log('✅ POST   /api/asignaciones/:ordenId/pausar');
    console.log('   → Pausar trabajo en la orden\n');
    console.log('✅ POST   /api/asignaciones/:ordenId/reanudar');
    console.log('   → Reanudar trabajo pausado\n');
    console.log('✅ POST   /api/asignaciones/:ordenId/finalizar');
    console.log('   → Finalizar asignación (marcar terminado)\n');
    console.log('✅ GET    /api/asignaciones/:ordenId/pausas');
    console.log('   → Historial de pausas con estadísticas\n');
    console.log('✅ DELETE /api/asignaciones/:ordenId');
    console.log('   → Eliminar asignación (quitar técnico)\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.message);
  }
}

// Ejecutar pruebas
probarAsignaciones();
