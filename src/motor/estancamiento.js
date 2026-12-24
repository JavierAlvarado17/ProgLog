// estancamiento.js
// Cuenta las sesiones seguidas sin mejora de un ejercicio. Funciones puras.
import { MOLESTIA_LIMITE } from './progresion.js';

// Posición de la carga: peso en kg o lugar de la variante en su cadena.
function nivelCarga(carga, cadena) {
  if (carga?.pesoKg !== undefined) return carga.pesoKg;
  if (carga?.ejercicioId !== undefined) {
    const indice = cadena?.pasos.findIndex((p) => p.ejercicioId === carga.ejercicioId) ?? -1;
    if (indice === -1) throw new Error(`"${carga.ejercicioId}" no está en la cadena recibida`);
    return indice;
  }
  return 0; // ejercicios sin carga (progresan solo por reps)
}

const sumar = (series, campo) => series.reduce((total, s) => total + s[campo], 0);

/**
 * 'mejora', 'igual' (no hubo mejora) o 'reinicio' (se bajó la carga).
 */
export function compararSesiones(anterior, actual, cadena) {
  const antes = nivelCarga(anterior.carga, cadena);
  const ahora = nivelCarga(actual.carga, cadena);
  if (ahora > antes) return 'mejora';
  if (ahora < antes) return 'reinicio';

  // Misma carga: se compara el mismo número de series (completo contra express)
  const n = Math.min(anterior.series.length, actual.series.length);
  const a = anterior.series.slice(0, n);
  const b = actual.series.slice(0, n);
  const difReps = sumar(b, 'reps') - sumar(a, 'reps');
  if (difReps > 0) return 'mejora';
  if (difReps === 0 && sumar(b, 'rir') > sumar(a, 'rir')) return 'mejora';
  return 'igual';
}

/**
 * @param {Object[]} historial  registros completos de UN ejercicio, del más antiguo al más nuevo:
 *        { carga, series: [{reps, rir}], molestia: {nivel} }
 * @param {Object} [cadena]     cadena de variantes, si el ejercicio progresa por variante
 */
export function sesionesSinMejora(historial, cadena) {
  const validas = historial.filter((r) => (r.molestia?.nivel ?? 0) < MOLESTIA_LIMITE);
  let contador = 0;
  for (let i = 1; i < validas.length; i++) {
    const resultado = compararSesiones(validas[i - 1], validas[i], cadena);
    contador = resultado === 'igual' ? contador + 1 : 0;
  }
  return contador;
}