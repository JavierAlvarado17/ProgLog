import { useEffect, useState } from 'react';

// Estado de React que se guarda en localStorage.
export function useGuardado(clave, inicial) {
  const [valor, setValor] = useState(() => {
    try {
      const texto = localStorage.getItem(clave);
      return texto ? JSON.parse(texto) : inicial;
    } catch {
      return inicial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
      console.error(`No se pudo guardar ${clave}`);
    }
  }, [clave, valor]);
  return [valor, setValor];
}
