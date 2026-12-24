// siguientePaso.js
// Calcula cuál es el siguiente paso de progresión de un ejercicio:
// el siguiente peso de una escalera de discos o la siguiente variante de una cadena.
// Son funciones puras: reciben los datos como parámetros (los JSON de la carpeta datos/).

/**
 * Siguiente peso de una escalera, o null si ya estás en el último.
 * Si el peso actual no está en la escalera, devuelve el primer paso mayor.
 */
export function siguientePasoPeso(escalera, pesoActual) {
  const mayores = escalera.pasos
    .map((paso) => paso.kg)
    .filter((kg) => kg > pesoActual)
    .sort((a, b) => a - b);
  if (mayores.length === 0) return null;
  return { tipo: 'peso', desde: pesoActual, hasta: mayores[0] };
}

/**
 * Siguiente variante de una cadena, o null si ya estás en la última.
 */
export function siguientePasoVariante(cadena, ejercicioIdActual) {
  const indice = cadena.pasos.findIndex((p) => p.ejercicioId === ejercicioIdActual);
  if (indice === -1) {
    throw new Error(`"${ejercicioIdActual}" no está en la cadena "${cadena.id}"`);
  }
  const siguiente = cadena.pasos[indice + 1];
  if (!siguiente) return null;
  return {
    tipo: 'variante',
    desde: cadena.pasos[indice].nombre,
    hasta: siguiente.nombre,
    ejercicioId: siguiente.ejercicioId,
  };
}

/**
 * Elige la escalera o la cadena según el tipo de progresión del ejercicio del plan.
 * @param {Object} ejercicioPlan  un elemento de mi_plan.json
 * @param {Object} estado         estado actual: { pesoKg } o { ejercicioId }
 * @param {Object} datos          { escaleras: [...], cadenas: [...] }
 * @returns el siguiente paso, o null si no hay (o si el ejercicio no progresa)
 */
export function obtenerSiguientePaso(ejercicioPlan, estado, datos) {
  const { progresion } = ejercicioPlan;

  if (progresion.tipo === 'peso') {
    if (!progresion.escalera) {
      throw new Error(`"${ejercicioPlan.id}" no tiene escalera de peso configurada`);
    }
    const escalera = datos.escaleras.find((e) => e.id === progresion.escalera);
    if (!escalera) throw new Error(`No existe la escalera "${progresion.escalera}"`);
    return siguientePasoPeso(escalera, estado.pesoKg);
  }

  if (progresion.tipo === 'variante') {
    const cadena = datos.cadenas.find((c) => c.id === progresion.cadena);
    if (!cadena) throw new Error(`No existe la cadena "${progresion.cadena}"`);
    return siguientePasoVariante(cadena, estado.ejercicioId);
  }

  // 'mantenimiento' u otros: no hay siguiente paso
  return null;
}
