-- Migración: Actualizar tabla pausa_asignacion para sistema de asignaciones
-- Fecha: 2026-11-18

BEGIN;

-- 1. Renombrar/eliminar tabla antigua si existe y crear nueva estructura
DROP TABLE IF EXISTS pausa_asignacion CASCADE;

-- 2. Crear tabla pausa_asignacion con nueva estructura
CREATE TABLE pausa_asignacion (
  id SERIAL PRIMARY KEY,
  orden_id INTEGER NOT NULL REFERENCES orden_servicio(id) ON DELETE CASCADE,
  motivo VARCHAR(100) NOT NULL,
  descripcion TEXT,
  fecha_inicio TIMESTAMP NOT NULL DEFAULT NOW(),
  fecha_fin TIMESTAMP,
  duracion_minutos INTEGER,
  usuario_id INTEGER REFERENCES usuario(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Crear índices
CREATE INDEX idx_pausa_orden ON pausa_asignacion(orden_id);
CREATE INDEX idx_pausa_fecha_inicio ON pausa_asignacion(fecha_inicio);
CREATE INDEX idx_pausa_activa ON pausa_asignacion(orden_id, fecha_fin) WHERE fecha_fin IS NULL;

-- 4. Comentarios
COMMENT ON TABLE pausa_asignacion IS 'Registro de pausas en el trabajo de órdenes de servicio';
COMMENT ON COLUMN pausa_asignacion.motivo IS 'Motivo de la pausa (esperando_refacciones, herramienta_no_disponible, etc.)';
COMMENT ON COLUMN pausa_asignacion.fecha_inicio IS 'Fecha y hora de inicio de la pausa';
COMMENT ON COLUMN pausa_asignacion.fecha_fin IS 'Fecha y hora de finalización de la pausa (NULL si está activa)';
COMMENT ON COLUMN pausa_asignacion.duracion_minutos IS 'Duración calculada en minutos cuando se finaliza la pausa';

COMMIT;

-- Mensaje de confirmación
DO $$ 
BEGIN 
  RAISE NOTICE 'Tabla pausa_asignacion actualizada correctamente';
END $$;
