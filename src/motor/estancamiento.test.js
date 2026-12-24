import { describe, test, expect } from 'vitest';
import { sesionesSinMejora } from './estancamiento.js';

const registro = (reps, rir = [2, 2, 2], carga = { pesoKg: 8.75 }, molestia = 0) => ({
  carga,
  molestia: { nivel: molestia },
  series: reps.map((r, i) => ({ reps: r, rir: rir[i] })),
});
const base = registro([10, 9, 8]);

describe('sesionesSinMejora', () => {
  test('sin historial o con una sola sesión es 0', () => {
    expect(sesionesSinMejora([])).toBe(0);
    expect(sesionesSinMejora([base])).toBe(0);
  });

  test('cuenta sesiones repetidas', () => {
    expect(sesionesSinMejora([base, base, base, base])).toBe(3);
  });

  test('más reps totales reinicia el contador', () => {
    expect(sesionesSinMejora([base, base, registro([10, 9, 9])])).toBe(0);
  });

  test('mismas reps con más RIR es mejora', () => {
    expect(sesionesSinMejora([base, registro([10, 9, 8], [3, 2, 2])])).toBe(0);
  });

  test('subir peso es mejora aunque bajen las reps', () => {
    expect(sesionesSinMejora([base, registro([6, 6, 6], [2, 2, 2], { pesoKg: 10 })])).toBe(0);
  });

  test('bajar peso reinicia el contador', () => {
    const liviana = registro([10, 9, 8], [2, 2, 2], { pesoKg: 7.5 });
    expect(sesionesSinMejora([base, base, liviana])).toBe(0);
  });

  test('express compara solo las series en común', () => {
    expect(sesionesSinMejora([base, registro([10, 9])])).toBe(1);
  });

  test('las sesiones con molestia no cuentan', () => {
    const dolor = registro([6, 6, 6], [2, 2, 2], { pesoKg: 8.75 }, 4);
    expect(sesionesSinMejora([base, dolor, base])).toBe(1);
  });

  test('una variante más difícil es mejora', () => {
    const cadena = { pasos: [{ ejercicioId: 'pull-up' }, { ejercicioId: 'c2b' }] };
    const antes = registro([12, 12, 12], [2, 2, 2], { ejercicioId: 'pull-up' });
    const despues = registro([5, 5, 5], [2, 2, 2], { ejercicioId: 'c2b' });
    expect(sesionesSinMejora([antes, despues], cadena)).toBe(0);
  });
});