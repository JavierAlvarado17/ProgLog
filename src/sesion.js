// Une el plan, lo que se escribe en pantalla y el motor. Funciones puras.
import { sugerirAccion } from './motor/progresion.js';
import { obtenerSiguientePaso } from './motor/siguientePaso.js';
import { sesionesSinMejora } from './motor/estancamiento.js';

export function ejerciciosDelDia(plan, dia, modo) {
  return plan.ejercicios.filter(
    (e) => (!e.dias || e.dias.includes(dia)) && (modo !== 'express' || e.express),
  );
}

export function cantidadSeries(ej, modo) {
  const s = modo === 'express' ? ej.express.series : ej.series;
  return typeof s === 'number' ? { min: s, max: s } : s;
}

const lleno = (v) => v !== undefined && v !== '';

// Devuelve las series completas, o null si falta alguna mínima o hay una a medias.
export function seriesCompletas(filas = [], min, conRir) {
  const usadas = filas.filter((f) => f && (lleno(f.reps) || lleno(f.rir)));
  const completas = usadas.every((f) => lleno(f.reps) && (!conRir || lleno(f.rir)));
  if (!completas || usadas.length < min) return null;
  return usadas.map((f) => ({ reps: Number(f.reps), rir: conRir ? Number(f.rir) : null }));
}

export function evaluar({ ej, registro, sesiones, datos }) {
  if (!registro || !ej.rirObjetivo) return null;
  const { tipo, cadena: idCadena } = ej.progresion;
  if (tipo === 'peso' && registro.carga?.pesoKg === undefined) return null;
  const cadena = datos.cadenas.find((c) => c.id === idCadena);
  const historial = sesiones
    .flatMap((s) => s.grupos.flatMap((g) => g.ejercicios))
    .filter((r) => r.planId === ej.id);
  const siguientePaso = obtenerSiguientePaso(ej, registro.carga ?? {}, datos);
  return {
    ...sugerirAccion({
      series: registro.series,
      rango: registro.rango,
      rirObjetivo: ej.rirObjetivo,
      molestia: registro.molestia.nivel,
      siguientePaso,
      sesionesSinMejora: sesionesSinMejora([...historial, registro], cadena),
    }),
    siguientePaso,
  };
}
