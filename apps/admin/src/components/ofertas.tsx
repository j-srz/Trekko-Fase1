import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FichaAdmin, ResenaFicha, RespuestaPaginada, Tarifa } from '@trekko/contracts';
import { parametros, type ClienteAdmin } from '../api';
import { fechaCorta, mensajeDe, moneda, PieDeTabla, Status } from './comunes';

const POR_PAGINA = 8;
const POR_PAGINA_RESENAS = 20;
const TIPOS: { valor: FichaAdmin['tipo']; etiqueta: string }[] = [
  { valor: 'lugar', etiqueta: 'Lugar' },
  { valor: 'servicio', etiqueta: 'Servicio' },
  { valor: 'actividad', etiqueta: 'Actividad' },
  { valor: 'evento', etiqueta: 'Evento' },
];
const ETIQUETA_TIPO: Record<FichaAdmin['tipo'], string> = {
  lugar: 'Lugar',
  servicio: 'Servicio',
  actividad: 'Actividad',
  evento: 'Evento',
};
const ETIQUETA_UNIDAD: Record<string, string> = {
  persona: 'por persona',
  vehiculo: 'por vehículo',
  grupo: 'por grupo',
};
const PERSONA: Record<string, string> = {
  adulto: 'Adulto',
  nino: 'Niño',
  estudiante: 'Estudiante',
  inapam: 'INAPAM',
  general: 'General',
};

type Vista = 'tarifas' | 'resenas';
type Detalle = { ficha: FichaAdmin; vista: Vista };
type ResenaLocal = ResenaFicha & { oculta: boolean };

/**
 * Ofertas (OLA-2, panel §8): fichas por tipo/estado/ejemplo, tarifas y
 * moderación de reseñas. `GET /admin/fichas` no filtra por texto ni destino, así
 * que la búsqueda se aplica en la página cargada (decisión OLA2B5-A03).
 */
export default function Ofertas({ cliente, refresco = 0 }: { cliente: ClienteAdmin; refresco?: number }) {
  const [datos, setDatos] = useState<RespuestaPaginada<FichaAdmin> | null>(null);
  const [pagina, setPagina] = useState(1);
  const [tipo, setTipo] = useState('');
  const [estado, setEstado] = useState('');
  const [esEjemplo, setEsEjemplo] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [tarifas, setTarifas] = useState<Tarifa[] | null>(null);
  const [resenas, setResenas] = useState<ResenaLocal[] | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState('');
  const [avisoDetalle, setAvisoDetalle] = useState('');
  const solicitud = useRef(0);
  const solicitudDetalle = useRef(0);
  const refrescoPrevio = useRef(refresco);

  const cargar = useCallback(async () => {
    const actual = ++solicitud.current;
    setCargando(true);
    setError('');
    try {
      const resultado = await cliente.solicitar<RespuestaPaginada<FichaAdmin>>(
        `/admin/fichas${parametros({
          page: pagina,
          limit: POR_PAGINA,
          tipo: tipo || undefined,
          estado: estado || undefined,
          esEjemplo: esEjemplo || undefined,
        })}`,
      );
      if (actual === solicitud.current) setDatos(resultado);
    } catch (fallo) {
      if (actual === solicitud.current) setError(mensajeDe(fallo));
    } finally {
      if (actual === solicitud.current) setCargando(false);
    }
  }, [cliente, esEjemplo, estado, pagina, tipo]);

  useEffect(() => {
    const timer = window.setTimeout(() => void cargar(), 200);
    return () => window.clearTimeout(timer);
  }, [cargar]);

  useEffect(() => {
    if (refresco === refrescoPrevio.current) return;
    refrescoPrevio.current = refresco;
    void cargar();
  }, [refresco]);

  const filas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto || !datos) return datos?.data ?? [];
    return datos.data.filter((ficha) =>
      ficha.nombre.toLowerCase().includes(texto) || (ficha.categoriaSlug ?? '').includes(texto));
  }, [busqueda, datos]);

  async function abrir(ficha: FichaAdmin, vista: Vista) {
    const actual = ++solicitudDetalle.current;
    setDetalle({ ficha, vista });
    setTarifas(null);
    setResenas(null);
    setErrorDetalle('');
    setAvisoDetalle('');
    setCargandoDetalle(true);
    try {
      if (vista === 'tarifas') {
        const resultado = await cliente.solicitar<Tarifa[]>(`/fichas/${ficha.id}/tarifas`);
        if (actual === solicitudDetalle.current) setTarifas(resultado);
      } else {
        const resultado = await cliente.solicitar<RespuestaPaginada<ResenaFicha>>(
          `/fichas/${ficha.id}/resenas${parametros({ page: 1, limit: POR_PAGINA_RESENAS })}`,
        );
        if (actual === solicitudDetalle.current) {
          setResenas(resultado.data.map((resena) => ({ ...resena, oculta: false })));
        }
      }
    } catch (fallo) {
      if (actual === solicitudDetalle.current) setErrorDetalle(mensajeDe(fallo));
    } finally {
      if (actual === solicitudDetalle.current) setCargandoDetalle(false);
    }
  }

  function cerrar() {
    solicitudDetalle.current += 1;
    setDetalle(null);
    setTarifas(null);
    setResenas(null);
  }

  async function alternarResena(resena: ResenaLocal) {
    const ocultar = !resena.oculta;
    if (!window.confirm(`¿Confirmas ${ocultar ? 'ocultar' : 'mostrar'} esta reseña de ${resena.autor.nombre}?`)) return;
    setErrorDetalle('');
    setAvisoDetalle('');
    try {
      await cliente.solicitar(`/admin/resenas/${resena.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oculta: ocultar }),
      });
      setResenas((previas) => previas?.map((fila) => (fila.id === resena.id ? { ...fila, oculta: ocultar } : fila)) ?? previas);
      setAvisoDetalle(ocultar
        ? 'Reseña ocultada. Deja de mostrarse y de contar en la calificación.'
        : 'Reseña visible de nuevo en la ficha.');
    } catch (fallo) {
      setErrorDetalle(mensajeDe(fallo));
    }
  }

  return (
    <section>
      <div className="page-heading list-heading">
        <div>
          <p className="eyebrow">GESTIÓN DE OFERTAS</p>
          <h1>Ofertas</h1>
          <p className="muted">Revisa lugares, servicios, actividades y eventos; consulta tarifas y modera reseñas.</p>
        </div>
        <span className="readonly-badge">● Solo administración</span>
      </div>
      <section className="panel-card data-panel">
        <div className="table-toolbar">
          <div className="search-wrap">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Buscar ofertas"
              placeholder="Buscar en esta página"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>
          <select aria-label="Filtrar por tipo de oferta" value={tipo} onChange={(event) => { setPagina(1); setTipo(event.target.value); }}>
            <option value="">Todos los tipos</option>
            {TIPOS.map((item) => <option key={item.valor} value={item.valor}>{item.etiqueta}</option>)}
          </select>
          <select aria-label="Filtrar por estado de la ficha" value={estado} onChange={(event) => { setPagina(1); setEstado(event.target.value); }}>
            <option value="">Todos los estados</option>
            <option value="publicado">Publicadas</option>
            <option value="borrador">Borradores</option>
            <option value="en_revision">En revisión</option>
            <option value="oculto">Ocultas</option>
          </select>
          <select aria-label="Filtrar por origen del dato" value={esEjemplo} onChange={(event) => { setPagina(1); setEsEjemplo(event.target.value); }}>
            <option value="">Datos reales y de ejemplo</option>
            <option value="false">Datos reales</option>
            <option value="true">Datos de ejemplo</option>
          </select>
          <button className="button subtle refresh-list" onClick={() => void cargar()}><span aria-hidden="true">⟳</span> Actualizar lista</button>
        </div>
        {error && <div className="notice error table-error" role="alert">{error}<button className="text-button" onClick={() => void cargar()}>Reintentar</button></div>}
        <div className="table-scroll">
          <table>
            <thead><tr><th>OFERTA</th><th>TIPO</th><th>ESTADO</th><th>PRECIOS</th><th>DATOS</th><th>ACCIONES</th></tr></thead>
            <tbody>
              {cargando && !datos ? <tr><td className="loading-cell" colSpan={6}>Cargando ofertas…</td></tr> : null}
              {filas.map((ficha) => (
                <tr key={ficha.id}>
                  <td>
                    <strong>{ficha.nombre}</strong>
                    <small>{ficha.categoriaSlug ?? 'Sin categoría'} · alta {fechaCorta(ficha.creadoEn)}</small>
                  </td>
                  <td><span className="role-pill">{ETIQUETA_TIPO[ficha.tipo]}</span></td>
                  <td><Status activo={ficha.estado === 'publicado'} etiqueta={ficha.estado} /></td>
                  <td>
                    {ficha.precioMin === null
                      ? '—'
                      : `${moneda(ficha.precioMin, 2)}${ficha.precioMax !== null && ficha.precioMax !== ficha.precioMin ? ` – ${moneda(ficha.precioMax, 2)}` : ''}`}
                    {ficha.unidadPrecio && <small>{ETIQUETA_UNIDAD[ficha.unidadPrecio] ?? ficha.unidadPrecio}</small>}
                  </td>
                  <td>
                    <span className="role-pill">{ficha.esEjemplo ? 'Ejemplo' : 'Real'}</span>
                    {ficha.destinoId !== null && <small className="block-sub">Destino {ficha.destinoId}</small>}
                  </td>
                  <td>
                    <div className="action-group">
                      <button
                        className="action-link"
                        aria-expanded={detalle?.ficha.id === ficha.id && detalle.vista === 'tarifas'}
                        onClick={() => void abrir(ficha, 'tarifas')}
                      >Tarifas</button>
                      <button
                        className="action-link"
                        aria-expanded={detalle?.ficha.id === ficha.id && detalle.vista === 'resenas'}
                        onClick={() => void abrir(ficha, 'resenas')}
                      >Reseñas</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filas.length === 0 && !cargando && (
                <tr><td className="empty-cell" colSpan={6}><span className="empty-icon">⌕</span><strong>No hay ofertas</strong><small>Prueba cambiando los filtros o la búsqueda.</small></td></tr>
              )}
              {cargando && datos?.data.length ? <tr><td className="loading-overlay" colSpan={6}>Actualizando lista…</td></tr> : null}
            </tbody>
          </table>
        </div>
        <PieDeTabla pagina={pagina} porPagina={POR_PAGINA} total={datos?.meta.total ?? null} cargando={cargando} onPagina={setPagina} />
      </section>

      {detalle && (
        <section className="panel-card detail-panel" aria-label={`${detalle.vista === 'tarifas' ? 'Tarifas' : 'Reseñas'} de ${detalle.ficha.nombre}`}>
          <div className="detail-heading">
            <div>
              <p className="eyebrow">{detalle.vista === 'tarifas' ? 'TARIFAS' : 'RESEÑAS'}</p>
              <h2>{detalle.ficha.nombre}</h2>
              <p className="muted">{ETIQUETA_TIPO[detalle.ficha.tipo]} · {detalle.ficha.esEjemplo ? 'Dato de ejemplo' : 'Dato real'}</p>
            </div>
            <button className="button subtle" onClick={cerrar}>Cerrar</button>
          </div>
          {errorDetalle && (
            <div className="notice error detail-notice" role="alert">
              {errorDetalle}
              <button className="text-button" onClick={() => void abrir(detalle.ficha, detalle.vista)}>Reintentar</button>
            </div>
          )}
          {avisoDetalle && <div className="notice success detail-notice" role="status">{avisoDetalle}</div>}
          {cargandoDetalle && <p className="detail-empty">Cargando información…</p>}
          {!cargandoDetalle && detalle.vista === 'tarifas' && (
            tarifas && tarifas.length > 0 ? (
              <div className="table-scroll">
                <table className="detail-table">
                  <thead><tr><th>NOMBRE</th><th>TIPO DE PERSONA</th><th>PRECIO</th><th>UNIDAD</th><th>BASE</th></tr></thead>
                  <tbody>
                    {tarifas.map((tarifa) => (
                      <tr key={tarifa.id}>
                        <td><strong>{tarifa.nombre}</strong>{tarifa.condiciones && <small>{tarifa.condiciones}</small>}</td>
                        <td>{PERSONA[tarifa.tipoPersona] ?? tarifa.tipoPersona}</td>
                        <td>{moneda(tarifa.precio, 2)} <small>{tarifa.moneda}</small></td>
                        <td>{ETIQUETA_UNIDAD[tarifa.unidad] ?? tarifa.unidad}</td>
                        <td>{tarifa.esBase ? <span className="role-pill base-pill">Base</span> : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="detail-empty">Esta ficha todavía no tiene tarifas registradas.</p>
          )}
          {!cargandoDetalle && detalle.vista === 'resenas' && (
            resenas && resenas.length > 0 ? (
              <ul className="review-list">
                {resenas.map((resena) => (
                  <li key={resena.id} className={resena.oculta ? 'review-hidden' : ''}>
                    <div className="review-top">
                      <strong>{resena.autor.nombre}</strong>
                      <span className="review-score">{resena.calificacion}/5</span>
                      {resena.origen === 'semilla' && <span className="role-pill">Ejemplo</span>}
                      <span className={`status-pill ${resena.oculta ? 'is-muted' : 'is-active'}`}>
                        <span className="dot" />{resena.oculta ? 'Oculta' : 'Visible'}
                      </span>
                    </div>
                    <p className="review-text">{resena.texto ?? 'Sin texto.'}</p>
                    <div className="review-foot">
                      <small>{fechaCorta(resena.creadoEn)}</small>
                      <button
                        className={`action-link ${resena.oculta ? '' : 'danger-link'}`}
                        aria-label={`${resena.oculta ? 'Mostrar' : 'Ocultar'} reseña de ${resena.autor.nombre}`}
                        onClick={() => void alternarResena(resena)}
                      >
                        {resena.oculta ? 'Mostrar' : 'Ocultar'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="detail-empty">No hay reseñas visibles para esta ficha.</p>
          )}
          {detalle.vista === 'resenas' && (
            <p className="detail-footnote">Las reseñas ocultas dejan de devolverse en la lista; en esta sesión puedes volver a mostrarlas con «Mostrar».</p>
          )}
        </section>
      )}
      <p className="list-footnote"><span className="dot green" /> La búsqueda de ofertas se aplica a las filas de la página cargada; la API no expone filtro por texto.</p>
    </section>
  );
}
