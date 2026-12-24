import { describe, test, expect } from 'vitest';
import { seriesCompletas } from './sesion.js';

describe('seriesCompletas', () => {
  const fila = { reps: '8', rir: '2' };
  test('espera las series mínimas', () => {
    expect(seriesCompletas([fila], 3, true)).toBeNull();
    expect(seriesCompletas([fila, fila, fila], 3, true)).toHaveLength(3);
  });
  test('una serie a medias no cuenta como completa', () => {
    expect(seriesCompletas([fila, fila, { reps: '8' }], 2, true)).toBeNull();
  });
});
