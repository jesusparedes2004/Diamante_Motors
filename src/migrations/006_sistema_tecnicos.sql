-- Migración 006: Sistema de Gestión de Técnicos
-- Fecha: 2026-10-22
-- Semana 9: Análisis de roles técnicos

-- 1. Agregar columnas para gestión de técnicos en tabla usuario
ALTER TABLE usuario 
ADD COLUMN IF NOT EXISTS especialidad VARCHAR(100),
ADD COLUMN IF NOT EXISTS certificaciones TEXT,
ADD COLUMN IF NOT EXISTS fecha_contratacion DATE,
ADD COLUMN IF NOT EXISTS telefono_trabajo VARCHAR(20),
ADD COLUMN IF NOT EXISTS horario_entrada TIME DEFAULT '08:00:00',
ADD COLUMN IF NOT EXISTS horario_salida TIME DEFAULT '17:00:00',
ADD COLUMN IF NOT EXISTS dias_trabajo VARCHAR(50) DEFAULT 'Lunes a Viernes',
ADD COLUMN IF NOT EXISTS comision_porcentaje DECIMAL(5,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS foto_perfil VARCHAR(255);

-- 2. Agregar campos de asignación de técnico a orden_servicio
ALTER TABLE orden_servicio
ADD COLUMN IF NOT EXISTS tecnico_asignado INTEGER REFERENCES usuario(id),
ADD COLUMN IF NOT EXISTS fecha_asignacion TIMESTAMP,
ADD COLUMN IF NOT EXISTS tiempo_estimado_horas DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS tiempo_real_horas DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS notas_tecnico TEXT;

-- 3. Crear tabla de historial de asignaciones
CREATE TABLE IF NOT EXISTS historial_asignacion_tecnico (
  id SERIAL PRIMARY KEY,
  orden_id INTEGER NOT NULL REFERENCES orden_servicio(id) ON DELETE CASCADE,
  tecnico_anterior INTEGER REFERENCES usuario(id),
  tecnico_nuevo INTEGER NOT NULL REFERENCES usuario(id),
  motivo_cambio TEXT,
  usuario_asigno INTEGER REFERENCES usuario(id),
  fecha_cambio TIMESTAMP DEFAULT NOW()
);

-- 4. Crear tabla de métricas de técnicos
CREATE TABLE IF NOT EXISTS metrica_tecnico (
  id SERIAL PRIMARY KEY,
  tecnico_id INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  periodo_inicio DATE NOT NULL,
  periodo_fin DATE NOT NULL,
  ordenes_completadas INTEGER DEFAULT 0,
  ordenes_en_proceso INTEGER DEFAULT 0,
  tiempo_promedio_horas DECIMAL(10,2) DEFAULT 0.00,
  calificacion_promedio DECIMAL(3,2) DEFAULT 0.00,
  ingresos_generados DECIMAL(10,2) DEFAULT 0.00,
  comision_ganada DECIMAL(10,2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(tecnico_id, periodo_inicio, periodo_fin)
);

-- 5. Crear tabla de disponibilidad de técnicos (para futuro sistema de citas)
CREATE TABLE IF NOT EXISTS disponibilidad_tecnico (
  id SERIAL PRIMARY KEY,
  tecnico_id INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  fecha DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  disponible BOOLEAN DEFAULT true,
  motivo_no_disponible VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(tecnico_id, fecha, hora_inicio)
);

-- 6. Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_orden_tecnico_asignado ON orden_servicio(tecnico_asignado);
CREATE INDEX IF NOT EXISTS idx_historial_tecnico_nuevo ON historial_asignacion_tecnico(tecnico_nuevo);
CREATE INDEX IF NOT EXISTS idx_historial_orden ON historial_asignacion_tecnico(orden_id);
CREATE INDEX IF NOT EXISTS idx_metrica_tecnico ON metrica_tecnico(tecnico_id, periodo_inicio);
CREATE INDEX IF NOT EXISTS idx_disponibilidad_tecnico_fecha ON disponibilidad_tecnico(tecnico_id, fecha);

-- 7. Trigger para registrar cambios de técnico automáticamente
CREATE OR REPLACE FUNCTION registrar_cambio_tecnico()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.tecnico_asignado IS DISTINCT FROM NEW.tecnico_asignado THEN
    INSERT INTO historial_asignacion_tecnico (
      orden_id, 
      tecnico_anterior, 
      tecnico_nuevo,
      motivo_cambio,
      fecha_cambio
    )
    VALUES (
      NEW.id,
      OLD.tecnico_asignado,
      NEW.tecnico_asignado,
      'Reasignación de técnico',
      NOW()
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_cambio_tecnico ON orden_servicio;
CREATE TRIGGER trigger_cambio_tecnico
AFTER UPDATE ON orden_servicio
FOR EACH ROW
EXECUTE FUNCTION registrar_cambio_tecnico();

-- 8. Función para calcular métricas de técnico
CREATE OR REPLACE FUNCTION calcular_metricas_tecnico(
  p_tecnico_id INTEGER,
  p_fecha_inicio DATE,
  p_fecha_fin DATE
)
RETURNS TABLE (
  ordenes_completadas BIGINT,
  ordenes_en_proceso BIGINT,
  tiempo_promedio NUMERIC,
  ingresos_totales NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(CASE WHEN os.estado = 'completada' THEN 1 END) as ordenes_completadas,
    COUNT(CASE WHEN os.estado IN ('pendiente', 'en_proceso', 'en_espera') THEN 1 END) as ordenes_en_proceso,
    AVG(os.tiempo_real_horas) as tiempo_promedio,
    SUM(CASE WHEN os.estado = 'completada' THEN os.costo_total ELSE 0 END) as ingresos_totales
  FROM orden_servicio os
  WHERE os.tecnico_asignado = p_tecnico_id
    AND os.fecha_ingreso BETWEEN p_fecha_inicio AND p_fecha_fin;
END;
$$ LANGUAGE plpgsql;

-- 9. Insertar técnicos de prueba (si no existen)
DO $$
DECLARE
  v_rol_tecnico_id INTEGER;
BEGIN
  -- Obtener ID del rol técnico
  SELECT id INTO v_rol_tecnico_id FROM rol WHERE nombre = 'tecnico' LIMIT 1;
  
  IF v_rol_tecnico_id IS NOT NULL THEN
    -- Técnico 1: Juan Pérez (Especialista en motor)
    INSERT INTO usuario (nombre, email, password, rol_id, nivel_tecnico, especialidad, fecha_contratacion, telefono_trabajo, activo)
    VALUES (
      'Juan Pérez Martínez',
      'juan.perez@diamantemotors.com',
      '$2b$10$example_hash_123', -- Cambiar por hash real
      v_rol_tecnico_id,
      'senior',
      'Motor y transmisión',
      '2024-01-15',
      '999-111-2222',
      true
    )
    ON CONFLICT (email) DO NOTHING;

    -- Técnico 2: María González (Especialista en sistema eléctrico)
    INSERT INTO usuario (nombre, email, password, rol_id, nivel_tecnico, especialidad, fecha_contratacion, telefono_trabajo, activo)
    VALUES (
      'María González López',
      'maria.gonzalez@diamantemotors.com',
      '$2b$10$example_hash_456',
      v_rol_tecnico_id,
      'intermedio',
      'Sistema eléctrico y diagnóstico',
      '2024-03-20',
      '999-333-4444',
      true
    )
    ON CONFLICT (email) DO NOTHING;

    -- Técnico 3: Carlos Ramírez (Mecánico general)
    INSERT INTO usuario (nombre, email, password, rol_id, nivel_tecnico, especialidad, fecha_contratacion, telefono_trabajo, activo)
    VALUES (
      'Carlos Ramírez Sánchez',
      'carlos.ramirez@diamantemotors.com',
      '$2b$10$example_hash_789',
      v_rol_tecnico_id,
      'junior',
      'Mantenimiento general',
      '2024-06-10',
      '999-555-6666',
      true
    )
    ON CONFLICT (email) DO NOTHING;

    RAISE NOTICE 'Técnicos de prueba insertados correctamente';
  ELSE
    RAISE NOTICE 'No se encontró el rol "tecnico" en la tabla rol';
  END IF;
END $$;

-- 10. Comentarios para documentación
COMMENT ON COLUMN usuario.especialidad IS 'Área de especialización del técnico';
COMMENT ON COLUMN usuario.certificaciones IS 'Certificaciones técnicas (JSON o texto separado por comas)';
COMMENT ON COLUMN usuario.comision_porcentaje IS 'Porcentaje de comisión sobre servicios realizados';
COMMENT ON COLUMN orden_servicio.tecnico_asignado IS 'ID del técnico responsable de la orden';
COMMENT ON COLUMN orden_servicio.tiempo_estimado_horas IS 'Tiempo estimado para completar el servicio';
COMMENT ON COLUMN orden_servicio.tiempo_real_horas IS 'Tiempo real que tomó completar el servicio';
COMMENT ON TABLE historial_asignacion_tecnico IS 'Registro de cambios en la asignación de técnicos';
COMMENT ON TABLE metrica_tecnico IS 'Métricas de desempeño por período de tiempo';
COMMENT ON TABLE disponibilidad_tecnico IS 'Control de disponibilidad para agendamiento de citas';

-- Fin de migración 006
