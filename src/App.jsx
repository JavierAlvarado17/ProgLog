import { useState } from 'react';
import planInicial from './datos/mi_plan.json';
import { escaleras } from './datos/escaleras.json';
import { cadenas } from './datos/cadenas.json';
import { useGuardado } from './almacen.js';
import { ejerciciosDelDia, cantidadSeries, seriesCompletas, evaluar } from './sesion.js';
import Ejercicio from './Ejercicio.jsx';
import MiPlan from './MiPlan.jsx';
import './App.css';

const datos = { escaleras, cadenas };
const nuevoId = () => crypto.randomUUID?.() ?? String(Date.now());

export default function App() {
  const [plan, setPlan] = useGuardado('proglog:plan', planInicial);
  const [sesiones, setSesiones] = useGuardado('proglog:sesiones', []);
  const [borrador, setBorrador] = useGuardado('proglog:borrador', {});
  const [dia, setDia] = useGuardado('proglog:dia', 1);
  const [modo, setModo] = useGuardado('proglog:modo', 'completo');
  const [aviso, setAviso] = useState('');
  const [verPlan, setVerPlan] = useState(false);
  const clave = `${dia}-${modo}`;

  const items = ejerciciosDelDia(plan, dia, modo).map((ej) => {
    const { min, max } = cantidadSeries(ej, modo);
    const entrada = {
      carga: ej.estadoInicial?.ejercicioId
        ? { ejercicioId: ej.estadoInicial.ejercicioId }
        : ej.estadoInicial,
      rango: ej.rango,
      filas: Array.from({ length: max }, () => ({})),
      molestia: 0,
      comentario: '',
      aceptar: false,
      ...borrador[clave]?.[ej.id],
    };
    entrada.filas = Array.from({ length: max }, (_, i) => entrada.filas[i] ?? {});
    const series = seriesCompletas(entrada.filas, min, Boolean(ej.rirObjetivo));
    const rango = entrada.rango.map(Number);
    const rangoValido = rango[0] > 0 && rango[0] <= rango[1];
    const registro = series && rangoValido && {
      planId: ej.id, carga: entrada.carga, rango, series,
      molestia: { nivel: entrada.molestia }, comentario: entrada.comentario,
    };
    const sugerencia = evaluar({ ej, registro, sesiones, datos });
    return { ej, entrada, series, registro, sugerencia };
  });
  const listos = items.filter((i) => i.registro);

  const cambiar = (id, cambios) => {
    setAviso('');
    setBorrador((b) => ({ ...b, [clave]: { ...b[clave], [id]: { ...b[clave]?.[id], ...cambios } } }));
  };

  // Al cambiar el plan se descarta lo anotado sin guardar de ese ejercicio.
  const limpiar = (id) => setBorrador((b) => Object.fromEntries(
    Object.entries(b).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([i]) => i !== id))])));
  const guardarEjercicio = (nuevo) => {
    const existe = plan.ejercicios.some((e) => e.id === nuevo.id);
    setPlan({ ...plan, ejercicios: existe
      ? plan.ejercicios.map((e) => (e.id === nuevo.id ? nuevo : e))
      : [...plan.ejercicios, nuevo] });
    limpiar(nuevo.id);
  };

  function guardar() {
    const bloques = plan.bloques
      .map((bloque) => ({
        tipo: bloque.formato === 'circuito' ? 'circuito' : 'suelto',
        ejercicios: listos.filter((i) => i.ej.bloque === bloque.id).map((i) => i.registro),
      }))
      .filter((g) => g.ejercicios.length);
    setSesiones([...sesiones, {
      id: nuevoId(),
      fecha: new Date().toLocaleDateString('sv-SE'),
      dia, modo, grupos: bloques,
    }]);
    setPlan({
      ...plan,
      ejercicios: plan.ejercicios.map((ej) => {
        const item = listos.find((i) => i.ej.id === ej.id);
        if (!item) return ej;
        const { entrada, sugerencia, registro } = item;
        const paso = entrada.aceptar && sugerencia?.siguientePaso;
        let estado = registro.carga;
        if (paso) estado = paso.tipo === 'peso' ? { pesoKg: paso.hasta } : { ejercicioId: paso.ejercicioId };
        return { ...ej, rango: registro.rango, estadoInicial: estado };
      }),
    });
    setBorrador({ ...borrador, [clave]: {} });
    setAviso(`Sesión guardada con ${listos.length} ejercicios.`);
  }

  return (
    <main>
      <header>
        <h1>ProgLog</h1>
        <nav>
          {[1, 2, 3].map((d) => (
            <button key={d} aria-pressed={dia === d} onClick={() => { setDia(d); setAviso(''); }}>Día {d}</button>
          ))}
          <button aria-pressed={modo === 'express'}
            onClick={() => setModo(modo === 'express' ? 'completo' : 'express')}>Express</button>
          <button aria-pressed={verPlan} onClick={() => setVerPlan(!verPlan)}>Mi plan</button>
        </nav>
      </header>

      {verPlan ? (
        <MiPlan plan={plan} datos={datos} alGuardar={guardarEjercicio}
          alBorrar={(id) => { setPlan({ ...plan, ejercicios: plan.ejercicios.filter((e) => e.id !== id) }); limpiar(id); }}
          alRestaurar={() => { setPlan(planInicial); setBorrador({}); }} />
      ) : (<>
      {plan.bloques.map((bloque) => {
        const delBloque = items.filter((i) => i.ej.bloque === bloque.id);
        if (!delBloque.length) return null;
        return (
          <section key={bloque.id}>
            <h2>{bloque.id}. {bloque.nombre}{bloque.vueltas && ` (circuito, ${bloque.vueltas} vueltas)`}</h2>
            {delBloque.map(({ ej, entrada, series, sugerencia }) => (
              <Ejercicio key={ej.id} ej={ej} entrada={entrada} series={series} sugerencia={sugerencia}
                datos={datos} cambiar={(c) => cambiar(ej.id, c)} />
            ))}
          </section>
        );
      })}

      <p role="status">{aviso}</p>
      <button className="guardar" disabled={!listos.length} onClick={guardar}>
        Guardar sesión ({listos.length} de {items.length})
      </button>
      </>)}
    </main>
  );
}
