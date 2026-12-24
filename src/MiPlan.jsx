import { useState } from 'react';
import { ejercicios as catalogo } from './datos/catalogo.json';
import { nuevo, aFormulario, aEjercicio, validar, filasRir } from './plan.js';
import './plan.css';

const crearId = () => `propio-${Date.now()}`;

export default function MiPlan({ plan, datos, alGuardar, alBorrar, alRestaurar }) {
  const [f, setF] = useState(null);
  const [error, setError] = useState('');
  const poner = (cambios) => setF({ ...f, ...cambios });
  const abrir = (form) => { setError(''); setF(form); window.scrollTo(0, 0); };

  if (!f) {
    return (
      <section>
        <button className="guardar" onClick={() => abrir(nuevo())}>Agregar ejercicio</button>
        {plan.bloques.map((b) => (
          <div key={b.id}>
            <h2>{b.id}. {b.nombre}</h2>
            {plan.ejercicios.filter((e) => e.bloque === b.id).map((e) => (
              <button className="item" key={e.id} onClick={() => abrir(aFormulario(e))}>
                {e.nombre}<small>{e.series.min === e.series.max ? e.series.max : `${e.series.min}-${e.series.max}`} × {e.rango.join('-')}</small>
              </button>
            ))}
          </div>
        ))}
        <button onClick={() => window.confirm('¿Volver al plan original? Se pierden tus cambios al plan, no el historial.') && alRestaurar()}>
          Restaurar plan original
        </button>
      </section>
    );
  }

  function guardar() {
    const problema = validar(f);
    if (problema) return setError(problema);
    const original = plan.ejercicios.find((e) => e.id === f.id);
    alGuardar(aEjercicio({ ...f, id: f.id ?? crearId() }, original, datos.cadenas));
    setF(null);
  }
  const num = (campo, etiqueta) => (
    <label>{etiqueta}
      <input type="number" inputMode="numeric" min="0" value={f[campo]} onChange={(e) => poner({ [campo]: e.target.value })} />
    </label>
  );
  const elegir = (campo, etiqueta, opciones) => (
    <label>{etiqueta}
      <select value={f[campo]} onChange={(e) => poner({ [campo]: e.target.value })}>
        {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
  const casilla = (marcada, texto, alCambiar) => (
    <label className="casilla" key={texto}><input type="checkbox" checked={marcada} onChange={alCambiar} />{texto}</label>
  );

  return (
    <article>
      <h3>{f.id ? 'Editar ejercicio' : 'Nuevo ejercicio'}</h3>
      <label>Nombre (puedes buscar en el catálogo o escribir uno)
        <input list="catalogo" value={f.nombre} onChange={(e) => poner({ nombre: e.target.value })} />
      </label>
      <datalist id="catalogo">{catalogo.map((e) => <option key={e.id} value={e.nombre} />)}</datalist>
      {elegir('bloque', 'Bloque', plan.bloques.map((b) => [b.id, `${b.id}. ${b.nombre}`]))}
      <div className="ajustes">
        {[1, 2, 3].map((d) => casilla(f.dias.includes(d), `Día ${d}`, () =>
          poner({ dias: f.dias.includes(d) ? f.dias.filter((x) => x !== d) : [...f.dias, d].sort() })))}
      </div>
      <div className="par">{num('min', 'Series mínimas')}{num('max', 'Series máximas')}</div>
      <div className="par">{num('repsMin', 'Reps mínimas')}{num('repsMax', 'Reps máximas')}</div>
      <div className="par">{num('descansoMin', 'Descanso desde (s)')}{num('descansoMax', 'hasta (s)')}</div>
      {elegir('tipo', 'Cómo progresa', [['peso', 'Por peso'], ['variante', 'Por variante'], ['reps', 'Solo por reps'], ['mantenimiento', 'Mantenimiento (sin sugerencias)']])}
      {f.tipo === 'peso' && elegir('escalera', 'Mancuerna', datos.escaleras.map((e) => [e.id, e.nombre]))}
      {f.tipo === 'variante' && elegir('cadena', 'Cadena de variantes', datos.cadenas.map((c) => [c.id, c.nombre ?? c.id]))}
      {f.tipo !== 'mantenimiento' && filasRir(f.rir, f.max).map((r, i, filas) => (
        <div className="serie" key={i}>
          <span>S{i + 1}</span>
          {[0, 1].map((j) => (
            <input key={j} type="number" min="0" aria-label={`RIR ${j ? 'máximo' : 'mínimo'} serie ${i + 1}`} value={r[j]}
              onChange={(e) => poner({ rir: filas.map((x, k) => (k === i ? x.map((v, m) => (m === j ? e.target.value : v)) : x)) })} />
          ))}
        </div>
      ))}
      {f.tipo !== 'mantenimiento' && <small>Cada fila es el RIR objetivo de la serie: desde y hasta.</small>}
      {casilla(f.porLado, 'Se hace por lado', () => poner({ porLado: !f.porLado }))}
      {casilla(f.express, 'Incluir en modo express', () => poner({ express: !f.express }))}
      {f.express && num('expressSeries', 'Series en express')}
      <p role="alert">{error}</p>
      <button className="guardar" onClick={guardar}>Guardar ejercicio</button>
      <button onClick={() => setF(null)}>Cancelar</button>
      {f.id && (
        <button onClick={() => {
          if (window.confirm(`¿Borrar ${f.nombre} del plan? El historial se conserva.`)) { alBorrar(f.id); setF(null); }
        }}>Borrar del plan</button>
      )}
    </article>
  );
}
