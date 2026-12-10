import { useCallback, useEffect, useRef, useState } from 'react';
import type { PrestadorPropio, RespuestaPaginada } from '@trekko/contracts';
import { parametros, type ClienteAdmin } from '../api';
import { fechaCorta, mensajeDe, PieDeTabla, Status } from './comunes';

const POR_PAGINA = 8;
const TIPOS: Record<string, string> = {
  persona: 'Persona',
  empresa: 'Empresa',
  cooperativa: 'Cooperativa',
};

type CambiosPrestador = { verificado?: boolean; estado?: 'activo' | 'suspendido' };

/**
 * Prestadores (OLA-2, panel §8): listado paginado y verificación/suspensión.
 * La fila se reemplaza con la respuesta del PATCH, no con una suposición local.
 */
export default function Prestadores({ cliente, refresco = 0 }: { cliente: ClienteAdmin; refresco?: number }) {
  const [datos, setDatos] = useState<RespuestaPaginada<PrestadorPropio> | null>(null);
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [q, setQ] = useState('');
  const [verificado, setVerificado] = useState('');
  const [estado, setEstado] = useState('');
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
      const resultado = await cliente.solicitar<RespuestaPaginada<PrestadorPropio>>(
        `/admin/prestadores${parametros({
          page: pagina,
          limit: POR_PAGINA,
          q,
          verificado: verificado || undefined,
          estado: estado || undefined,
        })}`,
      );
      if (actual === solicitud.current) setDatos(resultado);
    } catch (fallo) {
      if (actual === solicitud.current) setError(mensajeDe(fallo));
    } finally {
      if (actual === solicitud.current) setCargando(false);
    }
  }, [cliente, estado, pagina, q, verificado]);

  useEffect(() => {
    const timer = window.setTimeout(() => void cargar(), 200);
    return () => window.clearTimeout(timer);
  }, [cargar]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPagina(1);
      setQ(busqueda.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [busqueda]);

  useEffect(() => {
    if (refresco === refrescoPrevio.current) return;
    refrescoPrevio.current = refresco;
    void cargar();
  }, [refresco]);

  async function cambiar(prestador: PrestadorPropio, cambios: CambiosPrestador, hecho: string) {
    if (!window.confirm(`¿Confirmas ${hecho} a “${prestador.nombre}”?`)) return;
    setOcupado(prestador.id);
    setAviso('');
    setError('');
    try {
      const actualizado = await cliente.solicitar<PrestadorPropio>(`/admin/prestadores/${prestador.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cambios),
      });
      setDatos((previos) => previos
        ? { ...previos, data: previos.data.map((fila) => (fila.id === actualizado.id ? actualizado : fila)) }
        : previos);
      setAviso(`${actualizado.nombre}: ${hecho} correctamente.`);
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
          <p className="eyebrow">GESTIÓN DE PRESTADORES</p>
          <h1>Prestadores</h1>
          <p className="muted">Verifica la identidad y suspende prestadores que incumplen las reglas.</p>
        </div>
        <span className="readonly-badge">● Solo administración</span>
      </div>
      <section className="panel-card data-panel">
        <div className="table-toolbar">
          <div className="search-wrap">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Buscar prestadores"
              placeholder="Buscar por nombre o descripción"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>
          <select aria-label="Filtrar por verificación" value={verificado} onChange={(event) => { setPagina(1); setVerificado(event.target.value); }}>
            <option value="">Verificados y no verificados</option>
            <option value="true">Verificados</option>
            <option value="false">Sin verificar</option>
          </select>
          <select aria-label="Filtrar por estado del prestador" value={estado} onChange={(event) => { setPagina(1); setEstado(event.target.value); }}>
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="suspendido">Suspendidos</option>
          </select>
          <button className="button subtle refresh-list" onClick={() => void cargar()}><span aria-hidden="true">⟳</span> Actualizar lista</button>
        </div>
        {error && <div className="notice error table-error" role="alert">{error}<button className="text-button" onClick={() => void cargar()}>Reintentar</button></div>}
        {aviso && <div className="notice success table-error" role="status">{aviso}<button onClick={() => setAviso('')} aria-label="Cerrar aviso">×</button></div>}
        <div className="table-scroll">
          <table>
            <thead><tr><th>PRESTADOR</th><th>CONTACTO</th><th>VERIFICACIÓN</th><th>ESTADO</th><th>ACCIONES</th></tr></thead>
            <tbody>
              {cargando && !datos ? <tr><td className="loading-cell" colSpan={5}>Cargando prestadores…</td></tr> : null}
              {datos?.data.map((prestador) => (
                <tr key={prestador.id}>
                  <td>
                    <div className="person-cell">
                      <span className="avatar pale">{prestador.nombre.slice(0, 1).toUpperCase()}</span>
                      <div>
                        <strong>{prestador.nombre}</strong>
                        <small>{TIPOS[prestador.tipo] ?? prestador.tipo} · alta {fechaCorta(prestador.creadoEn)}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span>{prestador.telefono ?? prestador.whatsapp ?? 'Sin teléfono'}</span>
                    <small>{prestador.correoContacto ?? (prestador.usuarioId ? 'Cuenta vinculada' : 'Sin correo de contacto')}</small>
                  </td>
                  <td><Status activo={prestador.verificado} etiqueta={prestador.verificado ? 'Verificado' : 'Sin verificar'} /></td>
                  <td><Status activo={prestador.estado === 'activo'} etiqueta={prestador.estado} /></td>
                  <td>
                    <div className="action-group">
                      <button
                        className={`action-link ${prestador.verificado ? 'danger-link' : ''}`}
                        disabled={ocupado === prestador.id}
                        onClick={() => void cambiar(prestador, { verificado: !prestador.verificado }, prestador.verificado ? 'quitar la verificación' : 'verificar')}
                      >
                        {prestador.verificado ? 'Quitar verificación' : 'Verificar'}<span aria-hidden="true"> →</span>
                      </button>
                      <button
                        className={`action-link ${prestador.estado === 'activo' ? 'danger-link' : ''}`}
                        disabled={ocupado === prestador.id}
                        onClick={() => void cambiar(
                          prestador,
                          { estado: prestador.estado === 'activo' ? 'suspendido' : 'activo' },
                          prestador.estado === 'activo' ? 'suspender' : 'reactivar',
                        )}
                      >
                        {prestador.estado === 'activo' ? 'Suspender' : 'Reactivar'}<span aria-hidden="true"> →</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {datos?.data.length === 0 && !cargando && (
                <tr><td className="empty-cell" colSpan={5}><span className="empty-icon">⌕</span><strong>No hay prestadores</strong><small>Prueba cambiando los filtros o la búsqueda.</small></td></tr>
              )}
              {cargando && datos?.data.length ? <tr><td className="loading-overlay" colSpan={5}>Actualizando lista…</td></tr> : null}
            </tbody>
          </table>
        </div>
        <PieDeTabla pagina={pagina} porPagina={POR_PAGINA} total={datos?.meta.total ?? null} cargando={cargando} onPagina={setPagina} />
      </section>
      <p className="list-footnote"><span className="dot green" /> Verificar presta la insignia pública; suspender oculta su contacto y sus servicios publicados.</p>
    </section>
  );
}
