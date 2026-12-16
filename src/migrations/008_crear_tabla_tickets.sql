-- Migración: Crear tabla de tickets para Centro de Ayuda
-- Fecha: 2026-12-10

-- Tabla principal de tickets
CREATE TABLE IF NOT EXISTS ticket (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  titulo VARCHAR(255) NOT NULL,
  descripcion TEXT NOT NULL,
  corporativo VARCHAR(100) DEFAULT 'Diamante Motors',
  agencia VARCHAR(100) DEFAULT 'Mitsubishi',
  sucursal VARCHAR(100),
  producto_servicio VARCHAR(100),
  modulo VARCHAR(100),
  categoria VARCHAR(100),
  prioridad VARCHAR(20) DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta')),
  estado VARCHAR(20) DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_progreso', 'cerrado')),
  creado_en TIMESTAMP DEFAULT NOW(),
  actualizado_en TIMESTAMP DEFAULT NOW()
);

-- Tabla de mensajes de tickets
CREATE TABLE IF NOT EXISTS mensaje_ticket (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES ticket(id) ON DELETE CASCADE,
  usuario_id INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  mensaje TEXT NOT NULL,
  fecha_envio TIMESTAMP DEFAULT NOW()
);

-- Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_ticket_usuario ON ticket(usuario_id);
CREATE INDEX IF NOT EXISTS idx_ticket_estado ON ticket(estado);
CREATE INDEX IF NOT EXISTS idx_mensaje_ticket ON mensaje_ticket(ticket_id);
CREATE INDEX IF NOT EXISTS idx_mensaje_usuario ON mensaje_ticket(usuario_id);

-- Comentarios
COMMENT ON TABLE ticket IS 'Tickets de soporte técnico del Centro de Ayuda';
COMMENT ON TABLE mensaje_ticket IS 'Mensajes intercambiados en cada ticket';
