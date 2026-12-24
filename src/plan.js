// Convierte un ejercicio del plan en formulario y de vuelta. Funciones puras.
export const nuevo = () => ({
  id: null, nombre: '', bloque: 'A', dias: [1, 2, 3], min: 3, max: 3,
  repsMin: 8, repsMax: 12, descansoMin: 60, descansoMax: 90,
  tipo: 'reps', escalera: 'mancuerna_A', cadena: 'dominadas', porLado: false,
  express: false, expressSeries: 2,
  rir: [[2, 3], [2, 2], [1, 2]],
});

export function aFormulario(ej) {
  const base = nuevo();
  const s = ej.express?.series;
  return {
    ...base,
    id: ej.id, nombre: ej.nombre, bloque: ej.bloque, dias: ej.dias ?? base.dias,
    min: ej.series.min, max: ej.series.max, repsMin: ej.rango[0], repsMax: ej.rango[1],
    descansoMin: ej.descansoSeg?.[0] ?? '', descansoMax: ej.descansoSeg?.[1] ?? '',
    tipo: ej.progresion.tipo, porLado: ej.porLado,
    escalera: ej.progresion.escalera ?? base.escalera,
    cadena: ej.progresion.cadena ?? base.cadena,
    express: Boolean(ej.express), expressSeries: s?.max ?? s ?? base.expressSeries,
    rir: ej.rirObjetivo ?? base.rir,
  };
}

export function validar(f) {
  const n = (v) => Number(v);
  if (!f.nombre.trim()) return 'Escribe el nombre del ejercicio.';
  if (!f.dias.length) return 'Elige al menos un día.';
  if (!(n(f.min) >= 1 && n(f.max) >= n(f.min) && n(f.max) <= 10)) return 'Las series van de 1 a 10, y el mínimo no puede superar al máximo.';
  if (!(n(f.repsMin) >= 1 && n(f.repsMax) >= n(f.repsMin))) return 'Revisa el rango de reps.';
  if (f.express && !(n(f.expressSeries) >= 1 && n(f.expressSeries) <= n(f.max))) return 'Las series express van de 1 al máximo.';
  return null;
}

// RIR objetivo con exactamente una fila por serie (repite la última si faltan).
export const filasRir = (rir, max) =>
  Array.from({ length: Math.min(Number(max) || 0, 10) }, (_, i) => rir[i] ?? rir.at(-1));

export function aEjercicio(f, original, cadenas) {
  const progresion = { tipo: f.tipo };
  let estadoInicial = null;
  if (f.tipo === 'peso') {
    progresion.escalera = f.escalera;
    if (original?.progresion.escalera === f.escalera) estadoInicial = original.estadoInicial;
  }
  if (f.tipo === 'variante') {
    progresion.cadena = f.cadena;
    estadoInicial = original?.progresion.cadena === f.cadena
      ? original.estadoInicial
      : { ejercicioId: cadenas.find((c) => c.id === f.cadena).pasos[0].ejercicioId };
  }
  const anterior = original?.express;
  const series = anterior?.series?.max === Number(f.expressSeries) ? anterior.series : Number(f.expressSeries);
  return {
    ...original,
    id: f.id, nombre: f.nombre.trim(), bloque: f.bloque, porLado: f.porLado,
    dias: f.dias.length === 3 ? undefined : f.dias,
    series: { min: Number(f.min), max: Number(f.max) },
    rango: [Number(f.repsMin), Number(f.repsMax)],
    descansoSeg: [Number(f.descansoMin), Number(f.descansoMax)],
    rirObjetivo: f.tipo === 'mantenimiento' ? null
      : filasRir(f.rir, f.max).map((r) => r.map(Number).sort((a, b) => a - b)),
    progresion, estadoInicial,
    express: f.express ? { descansoSeg: [45, 60], ...anterior, series } : undefined,
  };
}
