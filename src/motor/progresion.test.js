import { describe, test, expect } from 'vitest';
import { sugerirAccion, ACCIONES } from './progresion.js';

// Los datos de estos tests salen de las filas de ejemplo del Excel.

describe('Filas de ejemplo del Excel', () => {
  test('OHP 13/12/11: la S3 no llegó al tope, sube reps', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 13, rir: 2 },
        { reps: 12, rir: 2 },
        { reps: 11, rir: 1 },
      ],
      rango: [6, 12],
      rirObjetivo: [[2, 3], [2, 2], [1, 2]],
    });
    expect(resultado.accion).toBe(ACCIONES.SUBIR_REPS);
    expect(resultado.motivo).toContain('S3');
  });

  test('Laterales 15/15/19 con S1 en RIR 3: sube reps', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 15, rir: 3 },
        { reps: 15, rir: 2 },
        { reps: 19, rir: 1 },
      ],
      rango: [12, 20],
      rirObjetivo: [[3, 3], [2, 3], [1, 2]],
    });
    expect(resultado.accion).toBe(ACCIONES.SUBIR_REPS);
  });

  test('Laterales con S1 en RIR 2 (objetivo 3): consolida', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 15, rir: 2 },
        { reps: 15, rir: 2 },
        { reps: 19, rir: 1 },
      ],
      rango: [12, 20],
      rirObjetivo: [[3, 3], [2, 3], [1, 2]],
    });
    expect(resultado.accion).toBe(ACCIONES.CONSOLIDAR);
  });

  test('Curl 13/12/11 con RIR en objetivo: sube reps', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 13, rir: 2 },
        { reps: 12, rir: 2 },
        { reps: 11, rir: 1 },
      ],
      rango: [8, 15],
      rirObjetivo: [[2, 3], [2, 2], [1, 2]],
    });
    expect(resultado.accion).toBe(ACCIONES.SUBIR_REPS);
  });

  test('Tríceps con S3 a RIR 0: consolida', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 16, rir: 2 },
        { reps: 15, rir: 1 },
        { reps: 10, rir: 0 },
      ],
      rango: [10, 15],
      rirObjetivo: [[2, 3], [2, 2], [2, 2]],
    });
    expect(resultado.accion).toBe(ACCIONES.CONSOLIDAR);
  });
});

describe('Face Pull 27/26/28 con mancuerna (todas sobre el tope de 20)', () => {
  const datos = {
    series: [
      { reps: 27, rir: 2 },
      { reps: 26, rir: 2 },
      { reps: 28, rir: 1 },
    ],
    rango: [12, 20],
    rirObjetivo: [[2, 3], [2, 3], null],
  };

  test('con siguiente paso de peso, sube peso', () => {
    const resultado = sugerirAccion({
      ...datos,
      siguientePaso: { tipo: 'peso', desde: 3.75, hasta: 5 },
    });
    expect(resultado.accion).toBe(ACCIONES.SUBIR_PESO);
    expect(resultado.motivo).toContain('5 kg');
  });

  test('sin siguiente paso, avisa que no hay y propone aumentar la tensión', () => {
    const resultado = sugerirAccion({ ...datos, siguientePaso: null });
    expect(resultado.accion).toBe(ACCIONES.SIN_SIGUIENTE_PASO);
  });
});

describe('Otras reglas', () => {
  test('todas las series en el tope con RIR en objetivo: sube peso', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 12, rir: 3 },
        { reps: 12, rir: 2 },
        { reps: 12, rir: 2 },
      ],
      rango: [6, 12],
      rirObjetivo: [[2, 3], [2, 2], [1, 2]],
      siguientePaso: { tipo: 'peso', desde: 8.75, hasta: 10 },
    });
    expect(resultado.accion).toBe(ACCIONES.SUBIR_PESO);
    expect(resultado.motivo).toContain('10 kg');
  });

  test('todas las series en el tope con siguiente variante: sube de variante', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 12, rir: 3 },
        { reps: 12, rir: 2 },
        { reps: 12, rir: 2 },
      ],
      rango: [5, 12],
      rirObjetivo: [[2, 3], [2, 2], [1, 2]],
      siguientePaso: { tipo: 'variante', desde: 'Pull Up', hasta: 'C2B Pull Up' },
    });
    expect(resultado.accion).toBe(ACCIONES.SUBIR_VARIANTE);
    expect(resultado.motivo).toContain('C2B Pull Up');
  });

  test('molestia de 3/10 manda sobre el resto: mantiene', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 12, rir: 3 },
        { reps: 12, rir: 3 },
        { reps: 12, rir: 3 },
      ],
      rango: [6, 12],
      molestia: 3,
    });
    expect(resultado.accion).toBe(ACCIONES.MANTENER);
  });

  test('tres sesiones sin mejora: sugiere descarga', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 8, rir: 2 },
        { reps: 8, rir: 2 },
        { reps: 8, rir: 2 },
      ],
      rango: [6, 12],
      sesionesSinMejora: 3,
    });
    expect(resultado.accion).toBe(ACCIONES.DESCARGA);
  });

  test('una serie bajo el mínimo del rango: consolida', () => {
    const resultado = sugerirAccion({
      series: [
        { reps: 8, rir: 2 },
        { reps: 6, rir: 2 },
        { reps: 5, rir: 1 },
      ],
      rango: [6, 12],
    });
    expect(resultado.accion).toBe(ACCIONES.CONSOLIDAR);
    expect(resultado.motivo).toContain('S3');
  });
});

describe('Validación de datos', () => {
  test('sin series lanza error', () => {
    expect(() => sugerirAccion({ series: [], rango: [6, 12] })).toThrow();
  });

  test('rango invertido lanza error', () => {
    expect(() =>
      sugerirAccion({ series: [{ reps: 8, rir: 2 }], rango: [12, 6] })
    ).toThrow();
  });
});
