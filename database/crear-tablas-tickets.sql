-- Script para crear tablas de Sistema de Tickets
-- Diamante Motors - Centro de Ayuda

-- Tabla principal de tickets
CREATE TABLE IF NOT EXISTS ticket (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  descripcion TEXT NOT NULL,
  corporativo VARCHAR(100) DEFAULT 'Diamante Motors',
  agencia VARCHAR(100) DEFAULT 'Mitsubishi',
  sucursal VARCHAR(100),
  producto_servicio VARCHAR(100),
  modulo VARCHAR(100),
  categoria VARCHAR(100),
  prioridad VARCHAR(20) NOT NULL CHECK (prioridad IN ('baja', 'media', 'alta')),
  estado VARCHAR(20) NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_progreso', 'cerrado')),
  usuario_creador_id INT REFERENCES usuario(id),
  tecnico_asignado_id INT REFERENCES usuario(id),
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_cierre TIMESTAMP
);

-- Tabla de mensajes del chat de tickets
CREATE TABLE IF NOT EXISTS mensaje_ticket (
  id SERIAL PRIMARY KEY,
  ticket_id INT NOT NULL REFERENCES ticket(id) ON DELETE CASCADE,
  usuario_id INT NOT NULL REFERENCES usuario(id),
  mensaje TEXT NOT NULL,
  fecha_envio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  leido BOOLEAN DEFAULT FALSE
);

-- Índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_ticket_estado ON ticket(estado);
CREATE INDEX IF NOT EXISTS idx_ticket_prioridad ON ticket(prioridad);
CREATE INDEX IF NOT EXISTS idx_ticket_usuario ON ticket(usuario_creador_id);
CREATE INDEX IF NOT EXISTS idx_mensaje_ticket ON mensaje_ticket(ticket_id);

-- Trigger para actualizar fecha_actualizacion
CREATE OR REPLACE FUNCTION actualizar_fecha_ticket()
RETURNS TRIGGER AS $$
BEGIN
  NEW.fecha_actualizacion = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_actualizar_fecha_ticket
BEFORE UPDATE ON ticket
FOR EACH ROW
EXECUTE FUNCTION actualizar_fecha_ticket();

-- Insertar categorías comunes
COMMENT ON COLUMN ticket.categoria IS 'Lentitud, Datos incorrectos, Integración, Bug/Error, Funcionalidad, Otros';
COMMENT ON COLUMN ticket.modulo IS 'Inventario, Órdenes, Dashboard, Clientes, Reportes, Otros';

-- Ver tickets creados
SELECT * FROM ticket ORDER BY fecha_creacion DESC;
