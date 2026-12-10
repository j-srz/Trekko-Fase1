import { useCallback, useEffect, useRef, useState } from 'react';
import type { Aporte, EstadoAporte, RespuestaPaginada } from '@trekko/contracts';
import { parametros, type ClienteAdmin } from '../api';
import { fechaCorta, mensajeDe, PieDeTabla, Status } from './comunes';

const POR_PAGINA = 8;
const ETIQUETA_ESTADO: Record<EstadoAporte, string> = {
  pendiente: 'Pendiente',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

/**
 * Aportes (OLA-2, E-57): cola de moderación. El filtro inicial es `pendiente`
 * para que lo primero que vea el equipo sea lo que espera revisión.
 */
export default function Aportes({ cliente, refresco = 0 }: { cliente: ClienteAdmin; refresco?: number }) {
  const [datos, setDatos] = useState<RespuestaPaginada<Aporte> | null>(null);
  const [pagina, setPagina] = useState(1);
  const [estado, setEstado] = useState<EstadoAporte | ''>('pendiente');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState<string | null>(null);
  const solicitud = useRef(0);
  const refrescoPrevio = useRef(refresco);

  const cargar = useCallback(async () => {
    const actual = ++solicitud.current;
    setCargando(true);
    setError('');
    try {
      const resultado = await cliente.solicitar<RespuestaPaginada<Aporte>>(
        `/admin/aportes${parametros({ page: pagina, limit: POR_PAGINA, estado: estado || undefined })}`,
      );
      if (actual === solicitud.current) setDatos(resultado);
    } catch (fallo) {
      if (actual === solicitud.current) setError(mensajeDe(fallo));
    } finally {
      if (actual === solicitud.current) setCargando(false);
    }
  }, [cliente, estado, pagina]);

  useEffect(() => {
    const timer = window.setTimeout(() => void cargar(), 200);
    return () => window.clearTimeout(timer);
  }, [cargar]);

  useEffect(() => {
    if (refresco === refrescoPrevio.current) return;
    refrescoPrevio.current = refresco;
    void cargar();
  }, [refresco]);

  async function moderar(aporte: Aporte, nuevo: Exclude<EstadoAporte, 'pendiente'>) {
    if (!window.confirm(`¿Confirmas ${nuevo === 'aprobado' ? 'aprobar' : 'rechazar'} este aporte?`)) return;
    setOcupado(aporte.id);
    setAviso('');
    setError('');
    try {
      await cliente.solicitar<Aporte>(`/admin/aportes/${aporte.id}/moderar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevo }),
      });
      setAviso(`Aporte ${nuevo === 'aprobado' ? 'aprobado' : 'rechazado'} correctamente.`);
      if (datos && datos.data.length === 1 && pagina > 1) setPagina(pagina - 1);
      else await cargar();
    } catch (fallo) {
      setError(mensajeDe(fallo));
    } finally {
      setOcupado(null);
    }
  }

  return (
    <section>
      <div className="page-heading list-heading">
        <div>
          <p className="eyebrow">MODERACIÓN DE APORTES</p>
          <h1>Aportes</h1>
          <p className="muted">Aprueba o rechaza las contribuciones de la comunidad antes de que alimenten la ficha.</p>
        </div>
        <span className="readonly-badge">● Solo administración</span>
      </div>
      <section className="panel-card data-panel">
        <div className="table-toolbar">
          <select aria-label="Filtrar aportes por estado" value={estado} onChange={(event) => { setPagina(1); setEstado(event.target.value as EstadoAporte | ''); }}>
            <option value="pendiente">Pendientes</option>
            <option value="aprobado">Aprobados</option>
            <option value="rechazado">Rechazados</option>
            <option value="">Todos los estados</option>
          </select>
          <button className="button subtle refresh-list" onClick={() => void cargar()}><span aria-hidden="true">⟳</span> Actualizar lista</button>
        </div>
        {error && <div className="notice error table-error" role="alert">{error}<button className="text-button" onClick={() => void cargar()}>Reintentar</button></div>}
        {aviso && <div className="notice success table-error" role="status">{aviso}<button onClick={() => setAviso('')} aria-label="Cerrar aviso">×</button></div>}
        <div className="table-scroll">
          <table>
            <thead><tr><th>FICHA</th><th>TIPO</th><th>APORTE</th><th>DURACIÓN</th><th>FOTOS</th><th>FECHA</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead>
            <tbody>
              {cargando && !datos ? <tr><td className="loading-cell" colSpan={8}>Cargando aportes…</td></tr> : null}
              {datos?.data.map((aporte) => (
                <tr key={aporte.id}>
                  <td>
                    <strong title={aporte.fichaId}>{aporte.fichaId.slice(0, 8)}…</strong>
                    <small title={aporte.usuarioId}>Usuario {aporte.usuarioId.slice(0, 8)}…</small>
                  </td>
                  <td><span className="role-pill">{aporte.tipo}</span></td>
                  <td className="aporte-texto"><span>{aporte.texto ?? 'Sin texto'}</span></td>
                  <td>{aporte.duracionMin === null ? '—' : `${aporte.duracionMin} min`}</td>
                  <td>
                    {aporte.fotos.length === 0 ? '—' : (
                      <div className="fotos-cell">
                        <span>{aporte.fotos.length} {aporte.fotos.length === 1 ? 'foto' : 'fotos'}</span>
                        {aporte.fotos.map((foto, indice) => (
                          <a key={foto} className="action-link" href={foto} target="_blank" rel="noreferrer">Foto {indice + 1}</a>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>{fechaCorta(aporte.creadoEn)}</td>
                  <td><Status activo={aporte.estado === 'aprobado'} etiqueta={ETIQUETA_ESTADO[aporte.estado]} /></td>
                  <td>
                    {aporte.estado === 'pendiente' ? (
                      <div className="action-group">
                        <button className="action-link" disabled={ocupado === aporte.id} onClick={() => void moderar(aporte, 'aprobado')}>Aprobar<span aria-hidden="true"> →</span></button>
                        <button className="action-link danger-link" disabled={ocupado === aporte.id} onClick={() => void moderar(aporte, 'rechazado')}>Rechazar<span aria-hidden="true"> →</span></button>
                      </div>
                    ) : '—'}
                  </td>
                </tr>
              ))}
              {datos?.data.length === 0 && !cargando && (
                <tr><td className="empty-cell" colSpan={8}><span className="empty-icon">⌕</span><strong>No hay aportes</strong><small>No hay aportes con este estado.</small></td></tr>
              )}
              {cargando && datos?.data.length ? <tr><td className="loading-overlay" colSpan={8}>Actualizando lista…</td></tr> : null}
            </tbody>
          </table>
        </div>
        <PieDeTabla pagina={pagina} porPagina={POR_PAGINA} total={datos?.meta.total ?? null} cargando={cargando} onPagina={setPagina} />
      </section>
      <p className="list-footnote"><span className="dot green" /> Aprobar habilita el aporte en la ficha; rechazar lo conserva como registro pero no lo publica.</p>
    </section>
  );
}
