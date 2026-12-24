import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  siguientePasoPeso,
  siguientePasoVariante,
  obtenerSiguientePaso,
} from './siguientePaso.js';

function leer(nombre) {
  return JSON.parse(readFileSync(new URL(`../datos/${nombre}`, import.meta.url), 'utf-8'));
}

const { escaleras } = leer('escaleras.json');
const { cadenas } = leer('cadenas.json');
const { ejercicios: plan } = leer('mi_plan.json');
const { ejercicios: catalogo } = leer('catalogo.json');

const escaleraA = escaleras.find((e) => e.id === 'mancuerna_A');
const escaleraB = escaleras.find((e) => e.id === 'mancuerna_B');
const cadenaDominadas = cadenas.find((c) => c.id === 'dominadas');
const ejercicioPlan = (id) => plan.find((e) => e.id === id);

describe('siguientePasoPeso', () => {
  test('de 8.75 kg pasa a 10 kg', () => {
    expect(siguientePasoPeso(escaleraA, 8.75)).toEqual({ tipo: 'peso', desde: 8.75, hasta: 10 });
  });

  test('en el último paso no hay siguiente', () => {
    expect(siguientePasoPeso(escaleraA, 17.5)).toBeNull();
    expect(siguientePasoPeso(escaleraB, 5)).toBeNull();
  });

  test('si el peso no está en la escalera, toma el primer paso mayor', () => {
    expect(siguientePasoPeso(escaleraA, 9).hasta).toBe(10);
  });
});

describe('siguientePasoVariante', () => {
  test('de Pull Up pasa a C2B Pull Up', () => {
    const paso = siguientePasoVariante(cadenaDominadas, 'pull-up');
    expect(paso.hasta).toBe('C2B Pull Up');
  });

  test('en la última variante no hay siguiente', () => {
    expect(siguientePasoVariante(cadenaDominadas, 'one-arm-pull-up')).toBeNull();
  });

  test('una variante que no está en la cadena lanza error', () => {
    expect(() => siguientePasoVariante(cadenaDominadas, 'dip')).toThrow();
  });
});

describe('obtenerSiguientePaso', () => {
  const datos = { escaleras, cadenas };

  test('ejercicio de peso: usa su escalera', () => {
    const paso = obtenerSiguientePaso(ejercicioPlan('ohp-una-mano'), { pesoKg: 8.75 }, datos);
    expect(paso.hasta).toBe(10);
  });

  test('ejercicio de variante: usa su cadena', () => {
    const paso = obtenerSiguientePaso(ejercicioPlan('pull-ups'), { ejercicioId: 'pull-up' }, datos);
    expect(paso.tipo).toBe('variante');
  });

  test('ejercicio de mantenimiento: no hay siguiente paso', () => {
    expect(obtenerSiguientePaso(ejercicioPlan('hip-hike'), {}, datos)).toBeNull();
  });

  test('ejercicio de reps (sin carga): no hay siguiente paso', () => {
    expect(obtenerSiguientePaso(ejercicioPlan('single-leg-rdl'), {}, datos)).toBeNull();
  });

  test('ejercicio de peso sin escalera configurada lanza error', () => {
    const sinEscalera = { id: 'x', progresion: { tipo: 'peso', escalera: null } };
    expect(() => obtenerSiguientePaso(sinEscalera, { pesoKg: 2.5 }, datos)).toThrow();
  });
});

describe('Consistencia de los datos', () => {
  test('las escaleras están en orden ascendente', () => {
    escaleras.forEach((escalera) => {
      const pesos = escalera.pasos.map((p) => p.kg);
      expect(pesos).toEqual([...pesos].sort((a, b) => a - b));
    });
  });

  test('todos los pasos de las cadenas existen en el catálogo', () => {
    const ids = new Set(catalogo.map((e) => e.id));
    cadenas.forEach((cadena) => {
      cadena.pasos.forEach((paso) => expect(ids.has(paso.ejercicioId)).toBe(true));
    });
  });

  test('el plan apunta a cadenas y escaleras que existen, con estado inicial válido', () => {
    plan.forEach((ej) => {
      const { progresion, estadoInicial } = ej;
      if (progresion.tipo === 'variante') {
        const cadena = cadenas.find((c) => c.id === progresion.cadena);
        expect(cadena).toBeDefined();
        expect(cadena.pasos.some((p) => p.ejercicioId === estadoInicial.ejercicioId)).toBe(true);
      }
      if (progresion.tipo === 'peso') {
        // Todo ejercicio de peso debe tener escalera
        const escalera = escaleras.find((e) => e.id === progresion.escalera);
        expect(escalera).toBeDefined();
        // El peso actual puede estar pendiente (null); si está, debe ser un paso real
        if (estadoInicial) {
          expect(escalera.pasos.some((p) => p.kg === estadoInicial.pesoKg)).toBe(true);
        }
      }
    });
  });

  test('cada ejercicio con RIR objetivo tiene uno por serie', () => {
    plan.forEach((ej) => {
      if (ej.rirObjetivo) {
        expect(ej.rirObjetivo.length).toBeGreaterThanOrEqual(ej.series.max);
      }
    });
  });
});
