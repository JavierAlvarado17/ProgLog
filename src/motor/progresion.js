// progresion.js
// Motor de sugerencias de doble progresión.
// Es una función pura: recibe los datos de un ejercicio y devuelve
// una acción con su motivo. No toca la interfaz ni guarda nada.

export const ACCIONES = {
  SUBIR_PESO: 'subir_peso',
  SUBIR_VARIANTE: 'subir_variante',
  SUBIR_REPS: 'subir_reps',
  CONSOLIDAR: 'consolidar',
  MANTENER: 'mantener',
  SIN_SIGUIENTE_PASO: 'sin_siguiente_paso',
  DESCARGA: 'descarga',
};

// Umbrales (se pueden cambiar sin tocar las reglas)
export const MOLESTIA_LIMITE = 3; // desde 3/10 no se sube carga
export const SESIONES_SIN_MEJORA_LIMITE = 3;
export const DIFERENCIA_RIR_MUY_BAJA = 2; // RIR 2 o más por debajo del objetivo

function respuesta(accion, motivo) {
  return { accion, motivo };
}

function validar({ series, rango }) {
  if (!Array.isArray(series) || series.length === 0) {
    throw new Error('Faltan las series del ejercicio');
  }
  series.forEach((serie, i) => {
    if (typeof serie.reps !== 'number' || typeof serie.rir !== 'number') {
      throw new Error(`La serie ${i + 1} necesita reps y RIR numéricos`);
    }
  });
  if (!Array.isArray(rango) || rango.length !== 2 || rango[0] > rango[1]) {
    throw new Error('El rango debe ser [mínimo, máximo]');
  }
}

// RIR mínimo aceptable de una serie, o null si esa serie no tiene objetivo
function rirMinimo(rirObjetivo, indice) {
  const objetivo = rirObjetivo ? rirObjetivo[indice] : null;
  return objetivo ? objetivo[0] : null;
}

/**
 * @param {Object} datos
 * @param {{reps:number, rir:number}[]} datos.series  series de la sesión, en orden
 * @param {[number, number]} datos.rango              rango meta de reps, ej. [6, 12]
 * @param {([number, number]|null)[]} [datos.rirObjetivo]  RIR objetivo por serie, ej. [[2,3],[2,2],[1,2]]
 * @param {number} [datos.molestia]                   molestia 0-10 de la zona trabajada
 * @param {Object|null} [datos.siguientePaso]          siguiente paso (ver siguientePaso.js):
 *        { tipo: 'peso', desde, hasta } o { tipo: 'variante', desde, hasta }; null si no hay
 * @param {number} [datos.sesionesSinMejora]          sesiones seguidas sin mejora
 */
export function sugerirAccion(datos) {
  validar(datos);

  const {
    series,
    rango,
    rirObjetivo = null,
    molestia = 0,
    siguientePaso = null,
    sesionesSinMejora = 0,
  } = datos;
  const [minReps, maxReps] = rango;

  // 1. Molestia: manda sobre todo lo demás
  if (molestia >= MOLESTIA_LIMITE) {
    return respuesta(
      ACCIONES.MANTENER,
      `Molestia ${molestia}/10: no se sube carga ni se fuerza el rango.`
    );
  }

  // 2. Estancamiento: varias sesiones sin mejorar
  if (sesionesSinMejora >= SESIONES_SIN_MEJORA_LIMITE) {
    return respuesta(
      ACCIONES.DESCARGA,
      `${sesionesSinMejora} sesiones sin mejora: conviene una descarga o cambiar de variante.`
    );
  }

  // 3. Alguna serie bajo el mínimo del rango
  const indiceBajoMinimo = series.findIndex((s) => s.reps < minReps);
  if (indiceBajoMinimo !== -1) {
    return respuesta(
      ACCIONES.CONSOLIDAR,
      `S${indiceBajoMinimo + 1} quedó en ${series[indiceBajoMinimo].reps}, bajo el mínimo de ${minReps}.`
    );
  }

  // 4. RIR muy por debajo del objetivo (llegaste casi al fallo antes de tiempo)
  const indiceRirMuyBajo = series.findIndex((s, i) => {
    const minimo = rirMinimo(rirObjetivo, i);
    return minimo !== null && s.rir <= minimo - DIFERENCIA_RIR_MUY_BAJA;
  });
  if (indiceRirMuyBajo !== -1) {
    return respuesta(
      ACCIONES.CONSOLIDAR,
      `S${indiceRirMuyBajo + 1} terminó con RIR ${series[indiceRirMuyBajo].rir}, muy por debajo del objetivo.`
    );
  }

  const rirPeorQueObjetivo = series.some((s, i) => {
    const minimo = rirMinimo(rirObjetivo, i);
    return minimo !== null && s.rir < minimo;
  });
  const todasEnElTope = series.every((s) => s.reps >= maxReps);

  // 5. Todas las series en el tope del rango y con RIR en objetivo: progresar
  if (todasEnElTope && !rirPeorQueObjetivo) {
    if (!siguientePaso) {
      return respuesta(
        ACCIONES.SIN_SIGUIENTE_PASO,
        `Todas las series llegaron al tope de ${maxReps} reps y no hay un siguiente paso: aumenta la tensión (lastre, tempo, pausa) o agrega un paso nuevo.`
      );
    }
    if (siguientePaso.tipo === 'variante') {
      return respuesta(
        ACCIONES.SUBIR_VARIANTE,
        `Todas las series llegaron al tope de ${maxReps} reps con RIR en objetivo: pasa de ${siguientePaso.desde} a ${siguientePaso.hasta} y vuelve al mínimo de ${minReps} reps.`
      );
    }
    return respuesta(
      ACCIONES.SUBIR_PESO,
      `Todas las series llegaron al tope de ${maxReps} reps con RIR en objetivo: sube de ${siguientePaso.desde} kg a ${siguientePaso.hasta} kg y vuelve al mínimo de ${minReps} reps.`
    );
  }

  // 6. Dentro del rango pero con RIR peor que el objetivo
  if (rirPeorQueObjetivo) {
    return respuesta(
      ACCIONES.CONSOLIDAR,
      'Las reps están en rango, pero el RIR quedó por debajo del objetivo: repite la misma carga.'
    );
  }

  // 7. Dentro del rango y con RIR en objetivo: subir reps en la serie más baja
  let indiceMasBaja = 0;
  series.forEach((s, i) => {
    if (s.reps < series[indiceMasBaja].reps) indiceMasBaja = i;
  });
  return respuesta(
    ACCIONES.SUBIR_REPS,
    `Dentro del rango con RIR en objetivo: S${indiceMasBaja + 1} quedó en ${series[indiceMasBaja].reps}, bajo el tope de ${maxReps}. Meta: +1 rep.`
  );
}
