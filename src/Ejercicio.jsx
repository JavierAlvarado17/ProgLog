const TITULOS = {
  subir_peso: 'Sube el peso',
  subir_variante: 'Sube de variante',
  subir_reps: 'Suma una rep',
  consolidar: 'Consolida',
  mantener: 'Mantén',
  sin_siguiente_paso: 'Aumenta la tensión',
  descarga: 'Descarga',
};

export default function Ejercicio({ ej, entrada, cambiar, series, sugerencia, datos }) {
  const { progresion } = ej;
  const escalera = datos.escaleras.find((e) => e.id === progresion.escalera);
  const cadena = datos.cadenas.find((c) => c.id === progresion.cadena);
  const fila = (i, campo, v) => {
    const filas = [...entrada.filas];
    filas[i] = { ...filas[i], [campo]: v };
    cambiar({ filas });
  };
  const numero = (valor, alCambiar, etiqueta, extra) => (
    <input type="number" inputMode="numeric" min="0" aria-label={etiqueta}
      value={valor ?? ''} onChange={(e) => alCambiar(e.target.value)} {...extra} />
  );

  return (
    <article>
      <h3>{ej.nombre}{ej.porLado && <small> por lado (anota el más débil)</small>}</h3>

      <div className="ajustes">
        {escalera && (
          <select aria-label="Peso" value={entrada.carga?.pesoKg ?? ''}
            onChange={(e) => cambiar({ carga: e.target.value ? { pesoKg: Number(e.target.value) } : null, aceptar: false })}>
            <option value="">Elige el peso</option>
            {escalera.pasos.map((p) => <option key={p.kg} value={p.kg}>{p.kg} kg</option>)}
          </select>
        )}
        {cadena && (
          <select aria-label="Variante" value={entrada.carga.ejercicioId}
            onChange={(e) => cambiar({ carga: { ejercicioId: e.target.value }, aceptar: false })}>
            {cadena.pasos.map((p) => <option key={p.ejercicioId} value={p.ejercicioId}>{p.nombre}</option>)}
          </select>
        )}
        <span className="rango">
          {numero(entrada.rango[0], (v) => cambiar({ rango: [v, entrada.rango[1]] }), 'Reps mínimas')}
          a
          {numero(entrada.rango[1], (v) => cambiar({ rango: [entrada.rango[0], v] }), 'Reps máximas')}
          reps
        </span>
      </div>

      {entrada.filas.map((f, i) => (
        <div className="serie" key={i}>
          <span>S{i + 1}</span>
          {numero(f?.reps, (v) => fila(i, 'reps', v), `Reps serie ${i + 1}`, { placeholder: 'reps' })}
          {ej.rirObjetivo && numero(f?.rir, (v) => fila(i, 'rir', v), `RIR serie ${i + 1}`, {
            placeholder: `RIR ${[...new Set(ej.rirObjetivo[i] ?? [])].join('-')}`,
          })}
        </div>
      ))}

      <label className="molestia">
        Molestia {entrada.molestia}/10
        <input type="range" min="0" max="10" value={entrada.molestia}
          onChange={(e) => cambiar({ molestia: Number(e.target.value) })} />
      </label>
      <input className="comentario" placeholder="Comentario" value={entrada.comentario}
        onChange={(e) => cambiar({ comentario: e.target.value })} />

      {ej.rirObjetivo && (
        <output className={sugerencia?.accion ?? 'espera'}>
          {sugerencia ? (
            <>
              <strong>{TITULOS[sugerencia.accion]}</strong> {sugerencia.motivo}
              {sugerencia.accion.startsWith('subir_') && sugerencia.siguientePaso && (
                <label>
                  <input type="checkbox" checked={entrada.aceptar}
                    onChange={(e) => cambiar({ aceptar: e.target.checked })} />
                  Usarlo la próxima vez
                </label>
              )}
            </>
          ) : series ? 'Elige el peso para ver la sugerencia.' : 'Completa las series para ver la sugerencia.'}
        </output>
      )}
    </article>
  );
}
