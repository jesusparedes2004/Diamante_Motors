-- Migración 005: Tabla orden_pieza para vincular inventario con órdenes
-- Fecha: 2026-10-22

-- Eliminar tabla si existe
DROP TABLE IF EXISTS orden_pieza CASCADE;

-- Crear tabla orden_pieza
CREATE TABLE orden_pieza (
  id SERIAL PRIMARY KEY,
  orden_id INTEGER NOT NULL REFERENCES orden_servicio(id) ON DELETE CASCADE,
  inventario_id INTEGER NOT NULL REFERENCES inventario(id) ON DELETE RESTRICT,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario DECIMAL(10, 2) NOT NULL CHECK (precio_unitario >= 0),
  subtotal DECIMAL(10, 2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
  estado VARCHAR(50) DEFAULT 'solicitado' CHECK (estado IN ('solicitado', 'aprobado', 'rechazado', 'instalado')),
  solicitado_por INTEGER NOT NULL REFERENCES usuario(id),
  aprobado_por INTEGER REFERENCES usuario(id),
  fecha_solicitud TIMESTAMP DEFAULT NOW(),
  fecha_aprobacion TIMESTAMP,
  notas TEXT,
  motivo_rechazo TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Índices para mejorar rendimiento
CREATE INDEX idx_orden_pieza_orden ON orden_pieza(orden_id);
CREATE INDEX idx_orden_pieza_inventario ON orden_pieza(inventario_id);
CREATE INDEX idx_orden_pieza_estado ON orden_pieza(estado);
CREATE INDEX idx_orden_pieza_solicitado_por ON orden_pieza(solicitado_por);

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_orden_pieza_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_orden_pieza_timestamp
BEFORE UPDATE ON orden_pieza
FOR EACH ROW
EXECUTE FUNCTION update_orden_pieza_timestamp();

-- Comentarios para documentación
COMMENT ON TABLE orden_pieza IS 'Piezas y refacciones utilizadas en órdenes de servicio';
COMMENT ON COLUMN orden_pieza.estado IS 'Estado: solicitado, aprobado, rechazado, instalado';
COMMENT ON COLUMN orden_pieza.subtotal IS 'Calculado automáticamente: cantidad * precio_unitario';
