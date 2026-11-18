-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRACIÓN 004: SISTEMA DE INVENTARIO
-- Fecha: 2026-10-18
-- Descripción: Tablas para control de piezas y refacciones
-- ═══════════════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────────────
-- 1. TABLA: proveedor (si no existe)
-- ──────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS proveedor (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  contacto VARCHAR(255),
  telefono VARCHAR(20),
  email VARCHAR(255),
  direccion TEXT,
  notas TEXT,
  activo BOOLEAN DEFAULT true,
  creado_en TIMESTAMP DEFAULT NOW(),
  actualizado_en TIMESTAMP DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────────────────────
-- 2. TABLA: inventario
-- ──────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventario (
  id SERIAL PRIMARY KEY,
  numero_parte VARCHAR(100) NOT NULL,
  codigo_barras VARCHAR(100) UNIQUE,
  nombre_pieza VARCHAR(255) NOT NULL,
  descripcion TEXT,
  categoria VARCHAR(100), -- frenos, motor, suspensión, eléctrico, etc.
  
  -- Ubicación en almacén
  ubicacion_pasillo VARCHAR(10),
  ubicacion_estante VARCHAR(10),
  ubicacion_nivel VARCHAR(10),
  
  -- Control de stock
  cantidad_disponible INTEGER DEFAULT 0,
  cantidad_minima INTEGER DEFAULT 5,
  
  -- Precios
  costo_unitario DECIMAL(10, 2), -- Costo de compra
  precio_unitario DECIMAL(10, 2), -- Precio de venta
  margen_ganancia DECIMAL(5, 2), -- Porcentaje de ganancia
  
  -- MIP (Marca de Identificación de Pieza - confirmar con empresa)
  mip VARCHAR(50),
  
  -- Proveedor
  proveedor_id INTEGER REFERENCES proveedor(id),
  
  -- Auditoría
  creado_por INTEGER REFERENCES usuario(id),
  creado_en TIMESTAMP DEFAULT NOW(),
  actualizado_en TIMESTAMP DEFAULT NOW(),
  
  -- Índices para búsqueda rápida
  CONSTRAINT inventario_numero_parte_key UNIQUE(numero_parte)
);

-- ──────────────────────────────────────────────────────────────────────────
-- 3. TABLA: movimiento_inventario (historial de entradas/salidas)
-- ──────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS movimiento_inventario (
  id SERIAL PRIMARY KEY,
  inventario_id INTEGER REFERENCES inventario(id) ON DELETE CASCADE,
  tipo VARCHAR(20) NOT NULL, -- entrada, salida, ajuste
  cantidad INTEGER NOT NULL,
  cantidad_anterior INTEGER,
  cantidad_nueva INTEGER,
  costo_unitario DECIMAL(10, 2),
  motivo TEXT, -- compra, venta, ajuste de inventario, pieza defectuosa
  orden_id INTEGER REFERENCES orden_servicio(id), -- Si es por una orden
  usuario_id INTEGER REFERENCES usuario(id),
  fecha TIMESTAMP DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────────────────────
-- 4. ÍNDICES para optimizar búsquedas
-- ──────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_inventario_codigo_barras ON inventario(codigo_barras);
CREATE INDEX IF NOT EXISTS idx_inventario_nombre_pieza ON inventario(nombre_pieza);
CREATE INDEX IF NOT EXISTS idx_inventario_categoria ON inventario(categoria);
CREATE INDEX IF NOT EXISTS idx_inventario_stock_bajo ON inventario(cantidad_disponible) 
  WHERE cantidad_disponible <= cantidad_minima;
CREATE INDEX IF NOT EXISTS idx_movimiento_inventario_fecha ON movimiento_inventario(fecha DESC);
CREATE INDEX IF NOT EXISTS idx_movimiento_inventario_tipo ON movimiento_inventario(tipo);

-- ──────────────────────────────────────────────────────────────────────────
-- 5. TRIGGER: Actualizar timestamp en inventario
-- ──────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION actualizar_timestamp_inventario()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_actualizar_inventario
BEFORE UPDATE ON inventario
FOR EACH ROW
EXECUTE FUNCTION actualizar_timestamp_inventario();

-- ──────────────────────────────────────────────────────────────────────────
-- 6. DATOS DE EJEMPLO (categorías comunes en taller Mitsubishi)
-- ──────────────────────────────────────────────────────────────────────────
INSERT INTO proveedor (nombre, contacto, telefono, email) VALUES
  ('Refaccionaria AutoParts', 'Juan Pérez', '999-123-4567', 'ventas@autoparts.com'),
  ('Distribuidora Mitsubishi', 'María López', '999-765-4321', 'contacto@mitsubishi.com'),
  ('Importadora Oriental', 'Carlos Gómez', '999-555-1234', 'info@oriental.com')
ON CONFLICT DO NOTHING;

-- Piezas de ejemplo (ajustar según necesidades reales)
INSERT INTO inventario (
  numero_parte, codigo_barras, nombre_pieza, descripcion, categoria,
  ubicacion_pasillo, ubicacion_estante, ubicacion_nivel,
  cantidad_disponible, cantidad_minima,
  costo_unitario, precio_unitario, proveedor_id
) VALUES
  ('MR-992341', '7501234567890', 'Filtro de Aceite', 'Filtro de aceite original Mitsubishi', 'Lubricación', 'A', '1', '2', 15, 5, 45.00, 85.00, 2),
  ('MR-968274', '7501234567891', 'Pastillas de Freno Delanteras', 'Juego de pastillas delanteras Eclipse Cross', 'Frenos', 'B', '3', '1', 8, 3, 650.00, 1200.00, 2),
  ('MR-571349', '7501234567892', 'Filtro de Aire', 'Filtro de aire de motor', 'Motor', 'A', '1', '3', 12, 5, 120.00, 220.00, 2),
  ('GEN-12345', '7501234567893', 'Aceite 10W-30', 'Aceite sintético 1L', 'Lubricación', 'C', '2', '1', 45, 10, 85.00, 150.00, 1),
  ('MR-403626', '7501234567894', 'Bujías', 'Juego de 4 bujías', 'Motor', 'A', '2', '2', 20, 8, 280.00, 520.00, 2)
ON CONFLICT (numero_parte) DO NOTHING;

-- ──────────────────────────────────────────────────────────────────────────
-- 7. FUNCIÓN: Obtener piezas con stock bajo
-- ──────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION obtener_stock_bajo()
RETURNS TABLE (
  id INTEGER,
  numero_parte VARCHAR,
  nombre_pieza VARCHAR,
  cantidad_disponible INTEGER,
  cantidad_minima INTEGER,
  ubicacion VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    i.id,
    i.numero_parte,
    i.nombre_pieza,
    i.cantidad_disponible,
    i.cantidad_minima,
    CONCAT(i.ubicacion_pasillo, '-', i.ubicacion_estante, '-', i.ubicacion_nivel) as ubicacion
  FROM inventario i
  WHERE i.cantidad_disponible <= i.cantidad_minima
  ORDER BY (i.cantidad_disponible::FLOAT / NULLIF(i.cantidad_minima, 0)) ASC;
END;
$$ LANGUAGE plpgsql;

-- ══════════════════════════════════════════════════════════════════════════
-- FIN DE MIGRACIÓN 004
-- ══════════════════════════════════════════════════════════════════════════
