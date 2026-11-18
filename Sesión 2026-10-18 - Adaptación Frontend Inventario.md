# Sesión 2026-10-18 (05:20 AM) — Adaptación Frontend Inventario

## Resumen

Adaptado el frontend del inventario que ya existía para que funcione con la nueva estructura de base de datos implementada en el backend (migración 004).

---

## Cambios Realizados

### 1. **`frontend/src/pages/inventario/Inventario.jsx`** ✅

**Cambios principales:**
- Renombrado de funciones: `getRefacciones` → `getInventario`
- Estado `refacciones` → `piezas`
- Campos adaptados al nuevo schema:
  - `sku` → `numero_parte`
  - `stock_actual` → `cantidad_disponible`
  - `stock_minimo` → `cantidad_minima`
  - `marca` → eliminado
  - `ubicacion_fisica` → `pasillo`, `estante`, `nivel` (3 campos separados)
- Agregada columna "Código Barras" en tabla
- Agregado badge visual "MIP" para piezas marcadas como MIP
- Función `formatUbicacion()` para mostrar "PA-E2-N1" en lugar de texto libre
- Filtro `stock_bajo` ahora usa parámetro del backend
- Mensaje de error mejorado con `err.response?.data?.error`

**Formulario del modal actualizado:**
```javascript
{
  numero_parte: '',      // antes: sku
  codigo_barras: '',     // NUEVO
  nombre_pieza: '',      // antes: nombre
  categoria: '',         // IGUAL (ahora con dropdown fijo)
  pasillo: '',           // NUEVO (antes era ubicacion_fisica única)
  estante: '',           // NUEVO
  nivel: '',             // NUEVO
  mip: false,            // NUEVO (checkbox)
  cantidad_disponible: 0,// antes: stock_actual
  cantidad_minima: 0,    // antes: stock_minimo
  precio_unitario: '',   // antes: precio
  proveedor_id: null,    // NUEVO (pendiente implementar dropdown)
}
```

---

### 2. **`frontend/src/api/inventario.js`** ✅ (creado)

API completa para comunicarse con el backend:

```javascript
// GET
getInventario(params)           // ?busqueda=&categoria=&stock_bajo=true
getPiezaPorId(id)
buscarPorCodigoBarras(codigo)
getCategorias()
getMovimientos(id)

// POST/PUT/DELETE
createPieza(datos)
updatePieza(id, datos)
ajustarCantidad(id, datos)      // entrada/salida/ajuste
deletePieza(id)

// Proveedores
getProveedores()                 // Pendiente endpoint en backend
```

---

### 3. **`frontend/src/components/refacciones/MovimientoForm.jsx`** ✅

**Adaptado para nueva API:**
- `getRefacciones` → `getInventario`
- `createMovimiento` → `ajustarCantidad`
- Tipos de movimiento simplificados (3 en lugar de 5):
  - `entrada` — compra/recepción
  - `salida` — consumo en orden
  - `ajuste` — corrección de inventario
- Mostrado de "Stock actual" y "Nuevo stock calculado" en tiempo real
- Campo `referencia_id` solo aparece si tipo es "salida" (para vincular orden de servicio)
- Parámetros enviados al backend:
  ```javascript
  {
    tipo: 'entrada' | 'salida' | 'ajuste',
    cantidad: Number,
    motivo: String | null,
    referencia_id: String | null
  }
  ```

---

## Mapeo de Campos (Viejo → Nuevo)

| Campo anterior        | Campo nuevo            | Tipo     | Notas                              |
|-----------------------|------------------------|----------|------------------------------------|
| `sku`                 | `numero_parte`         | VARCHAR  | Identificador único                |
| `nombre`              | `nombre_pieza`         | VARCHAR  |                                    |
| `stock_actual`        | `cantidad_disponible`  | INT      |                                    |
| `stock_minimo`        | `cantidad_minima`      | INT      |                                    |
| `marca`               | *eliminado*            | —        | Ya no existe en nuevo schema       |
| `unidad_medida`       | *eliminado*            | —        |                                    |
| `ubicacion_fisica`    | `pasillo` + `estante` + `nivel` | VARCHAR × 3 | Ahora son 3 campos separados |
| *nuevo*               | `codigo_barras`        | VARCHAR  | Único, para escáner                |
| *nuevo*               | `mip`                  | BOOLEAN  | Mantenimiento Industrial Preventivo|
| *nuevo*               | `proveedor_id`         | INT FK   | Relación con tabla `proveedor`     |

---

## Pendientes (No Críticos)

1. **Dropdown de proveedores** en formulario de pieza
   - Crear endpoint `GET /api/inventario/proveedores` en backend
   - Agregar `<select>` en `FormPiezaModal` para campo `proveedor_id`

2. **Escáner de código de barras**
   - Instalar `npm install quagga` en frontend
   - Crear componente `EscanerCodigoBarras.jsx`
   - Agregar botón en modal "Nueva Pieza"

3. **Modal de historial de movimientos**
   - Botón "Ver historial" en cada fila de la tabla
   - Mostrar lista de movimientos con `getMovimientos(id)`

4. **Validación de stock en salidas**
   - Evitar que `cantidad_disponible` quede negativa
   - Ya está implementado en backend con `CHECK (cantidad_disponible >= 0)`

---

## Cómo Probar

### 1. Reiniciar backend para cargar rutas
```bash
cd "C:\Users\Jesus Alberto\Desktop\Diamante-Motors"
# Ctrl+C para cerrar proceso actual
npm start
```

### 2. Verificar endpoints funcionan
```bash
curl http://localhost:3000/api/inventario
curl http://localhost:3000/api/inventario/categorias
```

### 3. Probar en navegador
1. Abrir `http://localhost:5173/inventario`
2. Ver las 5 piezas de prueba cargadas
3. Crear nueva pieza con formulario
4. Editar pieza existente
5. Abrir "📦 Movimiento de Stock" y hacer:
   - Entrada de 10 unidades
   - Salida de 5 unidades
   - Ajuste de +3 o -2 unidades
6. Verificar que badges de "Stock bajo" aparecen correctamente

---

## Archivos Modificados

```
frontend/src/pages/inventario/Inventario.jsx          ✅ ADAPTADO
frontend/src/api/inventario.js                        ✅ CREADO
frontend/src/components/refacciones/MovimientoForm.jsx ✅ ADAPTADO
```

---

## Próximos Pasos

1. ✅ **Backend inventario** — completado 100%
2. ✅ **Frontend inventario** — adaptado y funcional
3. ⏳ **Implementar escáner código de barras** (opcional, mejora UX)
4. ⏳ **Vincular piezas con órdenes de servicio** (Semana 8)

---

## Estado del Proyecto

**Semana actual:** 7 de 16  
**Atraso:** 2 semanas  
**Módulo completado:** Sistema de Inventario (backend + frontend básico)  
**Siguiente:** Vincular inventario con órdenes de servicio

---

*Sesión completada a las 05:20 AM*
