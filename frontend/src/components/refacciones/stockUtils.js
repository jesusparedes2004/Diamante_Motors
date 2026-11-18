// Devuelve la clase CSS según el nivel de stock
export function getStockEstado(stockActual, stockMinimo) {
  if (stockActual === 0) return 'agotado';
  if (stockActual <= stockMinimo) return 'bajo';
  return 'ok';
}

export function getStockEtiqueta(stockActual, stockMinimo) {
  if (stockActual === 0) return '⛔ Agotado';
  if (stockActual <= stockMinimo) return '⚠️ Stock bajo';
  return '✅ Disponible';
}
