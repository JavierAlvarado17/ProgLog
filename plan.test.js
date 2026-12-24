import { describe, test, expect } from 'vitest';
import { aFormulario, aEjercicio, validar, nuevo } from './plan.js';
import plan from './datos/mi_plan.json';
import { cadenas } from './datos/cadenas.json';

describe('formulario del plan', () => {
  test('editar sin cambios conserva el ejercicio', () => {
    plan.ejercicios.forEach((ej) => {
      const igual = aEjercicio(aFormulario(ej), ej, cadenas);
      expect(igual.rango).toEqual(ej.rango);
      expect(igual.estadoInicial).toEqual(ej.estadoInicial);
      expect(igual.express?.series).toEqual(ej.express?.series);
    });
  });
  test('más series agrega filas de RIR', () => {
    const f = { ...nuevo(), id: 'x', nombre: 'X', max: 4 };
    expect(aEjercicio(f, null, cadenas).rirObjetivo).toHaveLength(4);
  });
  test('pide nombre', () => expect(validar(nuevo())).toMatch(/nombre/));
});
