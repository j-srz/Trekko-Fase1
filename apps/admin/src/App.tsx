import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  crearClienteAdmin,
  iniciarSesion,
  parametros,
  type ItinerarioAdmin,
  type Pagina,
  type PoiAdmin,
  type RespuestaAuth,
  type UsuarioAdmin,
} from './api';
import Aportes from './components/aportes';
import { fechaCorta, mensajeDe, MetricCard, moneda, Status } from './components/comunes';
import Ofertas from './components/ofertas';
import Prestadores from './components/prestadores';

type Seccion = 'resumen' | 'cuentas' | 'prestadores' | 'ofertas' | 'aportes' | 'lugares' | 'itinerarios';
type Filtros = { q: string; estado?: string; activo?: string; esEjemplo?: string; destinoId?: string };

const POR_PAGINA = 8;
const SECCIONES: { id: Seccion; etiqueta: string; icono: string }[] = [
  { id: 'resumen', etiqueta: 'Resumen', icono: '◫' },
  { id: 'cuentas', etiqueta: 'Cuentas', icono: '◎' },
  { id: 'prestadores', etiqueta: 'Prestadores', icono: '★' },
  { id: 'ofertas', etiqueta: 'Ofertas', icono: '▦' },
  { id: 'aportes', etiqueta: 'Aportes', icono: '✎' },
  { id: 'lugares', etiqueta: 'Lugares', icono: '⌖' },
  { id: 'itinerarios', etiqueta: 'Itinerarios', icono: '↗' },
];
const SECCIONES_DE_LISTA: Seccion[] = ['cuentas', 'lugares', 'itinerarios'];
const TITULOS: Record<Seccion, string> = {
  resumen: 'Resumen',
  cuentas: 'Cuentas',
  prestadores: 'Prestadores',
  ofertas: 'Ofertas',
  aportes: 'Aportes',
  lugares: 'Lugares',
  itinerarios: 'Itinerarios',
};

type Metricas = {
  cuentas: number;
  lugares: number;
  itinerarios: number;
  prestadores: number;
  fichas: number;
  aportesPendientes: number;
};

function esSeccionDeLista(seccion: Seccion): boolean {
  return SECCIONES_DE_LISTA.includes(seccion);
}

function Login({ alEntrar, aviso }: { alEntrar: (sesion: RespuestaAuth) => void; aviso: string }) {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    setCargando(true);
    try {
      alEntrar(await iniciarSesion(correo, password));
    } catch (fallo) {
      setError(mensajeDe(fallo));
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="brand-mark">t</div>
        <p className="eyebrow">TREKKO · CONTROL CENTRAL</p>
        <h1>Administración</h1>
        <p className="muted">Inicia sesión con una cuenta administrativa autorizada.</p>
        {aviso && <p className="notice error" role="alert">{aviso}</p>}
        <form onSubmit={enviar}>
          <label htmlFor="correo">Correo electrónico</label>
          <input id="correo" type="email" autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="notice error" role="alert">{error}</p>}
          <button className="button primary full" disabled={cargando}>{cargando ? 'Verificando…' : 'Entrar al panel'}<span aria-hidden="true">→</span></button>
        </form>
        <p className="login-footnote"><span className="dot green" /> Acceso protegido por la API de Trekko</p>
      </section>
    </main>
  );
}

function App() {
  const [sesion, setSesion] = useState<RespuestaAuth | null>(null);
  const [seccion, setSeccion] = useState<Seccion>('resumen');
  const [cuentas, setCuentas] = useState<Pagina<UsuarioAdmin> | null>(null);
  const [lugares, setLugares] = useState<Pagina<PoiAdmin> | null>(null);
  const [itinerarios, setItinerarios] = useState<Pagina<ItinerarioAdmin> | null>(null);
  const [pagina, setPagina] = useState(1);
  const [filtros, setFiltros] = useState<Filtros>({ q: '' });
  const [busqueda, setBusqueda] = useState('');
  const [metricas, setMetricas] = useState<Metricas | null>(null);
  const [actualizandoMetricas, setActualizandoMetricas] = useState(false);
  const [errorMetricas, setErrorMetricas] = useState('');
  const [errorLista, setErrorLista] = useState('');
  const [cargandoLista, setCargandoLista] = useState(false);
  const [marcaActualizacion, setMarcaActualizacion] = useState<Date | null>(null);
  const [mensaje, setMensaje] = useState('');
  const [refresco, setRefresco] = useState(0);
  const listaSolicitud = useRef(0);
  const listaControlador = useRef<AbortController | null>(null);
  const metricasEnCurso = useRef(false);

  const cliente = useMemo(
    () => sesion
      ? crearClienteAdmin(
          sesion,
          (nuevaSesion) => setSesion(nuevaSesion),
          () => {
            setSesion(null);
            setMensaje('La sesión administrativa ya no está disponible. Inicia sesión de nuevo.');
          },
        )
      : null,
    [sesion?.usuario.id],
  );

  const cargarMetricas = useCallback(async () => {
    if (!cliente || metricasEnCurso.current || document.visibilityState !== 'visible') return;
    metricasEnCurso.current = true;
    setActualizandoMetricas(true);
    try {
      const [usuarios, pois, viajes, prestadores, fichas, aportes] = await Promise.all([
        cliente.solicitar<Pagina<UsuarioAdmin>>(`/admin/usuarios${parametros({ estado: 'activa', page: 1, limit: 1 })}`),
        cliente.solicitar<Pagina<PoiAdmin>>(`/admin/pois${parametros({ activo: 'true', page: 1, limit: 1 })}`),
        cliente.solicitar<Pagina<ItinerarioAdmin>>(`/admin/itinerarios${parametros({ page: 1, limit: 1 })}`),
        cliente.solicitar<Pagina<unknown>>(`/admin/prestadores${parametros({ page: 1, limit: 1 })}`),
        cliente.solicitar<Pagina<unknown>>(`/admin/fichas${parametros({ page: 1, limit: 1 })}`),
        cliente.solicitar<Pagina<unknown>>(`/admin/aportes${parametros({ estado: 'pendiente', page: 1, limit: 1 })}`),
      ]);
      setMetricas({
        cuentas: usuarios.meta.total,
        lugares: pois.meta.total,
        itinerarios: viajes.meta.total,
        prestadores: prestadores.meta.total,
        fichas: fichas.meta.total,
        aportesPendientes: aportes.meta.total,
      });
      setMarcaActualizacion(new Date());
      setErrorMetricas('');
    } catch (error) {
      setErrorMetricas(mensajeDe(error));
    } finally {
      metricasEnCurso.current = false;
      setActualizandoMetricas(false);
    }
  }, [cliente]);

  const cargarLista = useCallback(async () => {
    if (!cliente || !esSeccionDeLista(seccion)) return;
    const solicitud = ++listaSolicitud.current;
    listaControlador.current?.abort();
    const controlador = new AbortController();
    listaControlador.current = controlador;
    setCargandoLista(true);
    setErrorLista('');
    const filtroActivo = filtros.activo === '' || filtros.activo === undefined
      ? undefined
      : filtros.activo;
    const filtroEjemplo = filtros.esEjemplo === '' || filtros.esEjemplo === undefined
      ? undefined
      : filtros.esEjemplo;
    const base = { q: filtros.q, page: pagina, limit: POR_PAGINA };
    try {
      if (seccion === 'cuentas') {
        const resultado = await cliente.solicitar<Pagina<UsuarioAdmin>>(
          `/admin/usuarios${parametros({ ...base, estado: filtros.estado })}`,
          { signal: controlador.signal },
        );
        if (solicitud === listaSolicitud.current) setCuentas(resultado);
      } else if (seccion === 'lugares') {
        const resultado = await cliente.solicitar<Pagina<PoiAdmin>>(
          `/admin/pois${parametros({ ...base, activo: filtroActivo, esEjemplo: filtroEjemplo, destinoId: filtros.destinoId })}`,
          { signal: controlador.signal },
        );
        if (solicitud === listaSolicitud.current) setLugares(resultado);
      } else {
        const resultado = await cliente.solicitar<Pagina<ItinerarioAdmin>>(
          `/admin/itinerarios${parametros({ page: pagina, limit: POR_PAGINA })}`,
          { signal: controlador.signal },
        );
        if (solicitud === listaSolicitud.current) setItinerarios(resultado);
      }
    } catch (error) {
      if (!controlador.signal.aborted && solicitud === listaSolicitud.current) {
        setErrorLista(mensajeDe(error));
      }
    } finally {
      if (solicitud === listaSolicitud.current) {
        listaControlador.current = null;
        setCargandoLista(false);
      }
    }
  }, [cliente, filtros, pagina, seccion]);

  useEffect(() => {
    if (!sesion) return;
    void cargarMetricas();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void cargarMetricas();
    }, 10_000);
    const alVolver = () => {
      if (document.visibilityState === 'visible') void cargarMetricas();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [cargarMetricas, sesion]);

  useEffect(() => {
    if (!esSeccionDeLista(seccion)) {
      listaControlador.current?.abort();
      return;
    }
    const timer = window.setTimeout(() => void cargarLista(), 200);
    return () => {
      window.clearTimeout(timer);
      listaSolicitud.current += 1;
      listaControlador.current?.abort();
    };
  }, [cargarLista, seccion]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPagina(1);
      setFiltros((previos) => ({ ...previos, q: busqueda.trim() }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [busqueda]);

  function cambiarSeccion(nueva: Seccion) {
    setSeccion(nueva);
    setPagina(1);
    setBusqueda('');
    setFiltros({ q: '' });
    setErrorLista('');
    setMensaje('');
  }

  async function cambiarEstadoPoi(poi: PoiAdmin) {
    const accion = poi.activo ? 'ocultar' : 'reactivar';
    if (!window.confirm(`¿Confirmas ${accion} “${poi.nombre}”?`)) return;
    if (!cliente) return;
    setMensaje('');
    try {
      await cliente.solicitar<PoiAdmin>(`/admin/pois/${poi.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activo: !poi.activo }),
      });
      setMensaje(`Lugar ${poi.activo ? 'ocultado' : 'reactivado'} correctamente.`);
      await Promise.all([cargarLista(), cargarMetricas()]);
    } catch (error) {
      setErrorLista(mensajeDe(error));
    }
  }

  async function salir() {
    const clienteActual = cliente;
    setMetricas(null);
    if (clienteActual) {
      try {
        await clienteActual.cerrarSesion();
      } catch (error) {
        setMensaje(`La sesión se cerró en este navegador, pero la revocación falló: ${mensajeDe(error)}`);
      } finally {
        setSesion(null);
      }
    } else {
      setSesion(null);
    }
  }

  if (!sesion) return <Login aviso={mensaje} alEntrar={(nuevaSesion) => { setMensaje(''); setSesion(nuevaSesion); }} />;
  if (!cliente) return null;

  const totalPaginas = (total: number) => Math.max(1, Math.ceil(total / POR_PAGINA));
  const paginaVisible = seccion === 'cuentas' ? cuentas : seccion === 'lugares' ? lugares : itinerarios;
  const cuentaActivo = seccion === 'cuentas' ? cuentas : null;
  const poiActivo = seccion === 'lugares' ? lugares : null;
  const viajeActivo = seccion === 'itinerarios' ? itinerarios : null;

  function actualizarSeccion() {
    void cargarMetricas();
    if (esSeccionDeLista(seccion)) void cargarLista();
    else if (seccion !== 'resumen') setRefresco((previo) => previo + 1);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); cambiarSeccion('resumen'); }}>
          <span className="brand-mark small">t</span><span>Trekko<span className="brand-sub">ADMIN CONSOLE</span></span>
        </a>
        <div className="nav-label">ESPACIO DE TRABAJO</div>
        <nav aria-label="Navegación principal">
          {SECCIONES.map((item) => (
            <button key={item.id} className={`nav-item ${seccion === item.id ? 'selected' : ''}`} onClick={() => cambiarSeccion(item.id)}>
              <span className="nav-icon" aria-hidden="true">{item.icono}</span>{item.etiqueta}
              {item.id === 'cuentas' && metricas && <span className="nav-count">{metricas.cuentas}</span>}
              {item.id === 'aportes' && metricas && metricas.aportesPendientes > 0 && <span className="nav-count">{metricas.aportesPendientes}</span>}
            </button>
          ))}
          <div className="nav-item disabled" aria-disabled="true"><span className="nav-icon" aria-hidden="true">▤</span>Reportes <span className="soon">PRONTO</span></div>
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-box"><span className="dot green" /><div><strong>Sesión segura</strong><small>Acceso administrativo</small></div></div>
          <div className="profile-row"><div className="avatar">{sesion.usuario.nombre.slice(0, 1).toUpperCase()}</div><div className="profile-copy"><strong>{sesion.usuario.nombre}</strong><small>Administrador</small></div><button className="icon-button" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => void salir()}>↪</button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Panel</span><b>/</b><strong>{TITULOS[seccion]}</strong></div>
          <div className="top-actions">
            <div className={`live-indicator ${actualizandoMetricas ? 'refreshing' : ''}`}><span className="dot green" />{actualizandoMetricas ? 'Actualizando' : 'Actualización automática'}</div>
            <button className="button subtle" onClick={actualizarSeccion}><span aria-hidden="true">⟳</span> Actualizar</button>
          </div>
        </header>

        <div className="content">
          {mensaje && <div className="notice success" role="status">{mensaje}<button onClick={() => setMensaje('')} aria-label="Cerrar aviso">×</button></div>}
          {seccion === 'resumen' ? (
            <section>
              <div className="page-heading">
                <div><p className="eyebrow">VISTA GENERAL</p><h1>Tu destino, bajo control.</h1><p className="muted">Actividad y salud de la plataforma Trekko en un solo lugar.</p></div>
                <div className="updated-label"><span className="dot green" />{marcaActualizacion ? `Sincronizado ${marcaActualizacion.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}` : 'Esperando datos'}</div>
              </div>
              {errorMetricas && <div className="notice error" role="alert">{errorMetricas}<button className="text-button" onClick={() => void cargarMetricas()}>Reintentar</button></div>}
              <div className="metric-grid">
                <MetricCard titulo="Cuentas activas" valor={metricas?.cuentas} nota="Cuentas habilitadas" icono="◎" color="mint" />
                <MetricCard titulo="Lugares visibles" valor={metricas?.lugares} nota="POIs activos en el catálogo" icono="⌖" color="blue" />
                <MetricCard titulo="Itinerarios activos" valor={metricas?.itinerarios} nota="Itinerarios no eliminados" icono="↗" color="amber" />
                <div className="metric-card report-card"><div className="metric-top"><span className="metric-icon rose">▤</span><span className="metric-tag pending">Pendiente</span></div><div className="metric-value">—</div><div className="metric-title">Reportes abiertos</div><p className="metric-note">Se habilitará al completar BACK-11</p></div>
                <MetricCard titulo="Prestadores" valor={metricas?.prestadores} nota="Verificados y pendientes de verificar" icono="★" color="mint" />
                <MetricCard titulo="Ofertas del catálogo" valor={metricas?.fichas} nota="Lugares, servicios, actividades y eventos" icono="▦" color="blue" />
                <MetricCard titulo="Aportes pendientes" valor={metricas?.aportesPendientes} nota="Esperando moderación" icono="✎" color="amber" />
              </div>
              <div className="dashboard-lower">
                <section className="panel-card welcome-panel"><div className="panel-heading"><div><p className="eyebrow">CENTRO DE OPERACIONES</p><h2>Todo en orden, {sesion.usuario.nombre.split(' ')[0]}.</h2></div><div className="big-orbit">✳</div></div><p>El panel consulta únicamente datos administrativos autorizados. Las cifras se actualizan automáticamente cada 10 segundos mientras esta pestaña está visible.</p><div className="welcome-footer"><span><span className="dot green" /> Conectado a Trekko API</span><button className="text-button" onClick={() => cambiarSeccion('lugares')}>Gestionar lugares <span aria-hidden="true">→</span></button></div></section>
                <section className="panel-card quick-panel"><div className="panel-heading"><div><p className="eyebrow">ACCESOS RÁPIDOS</p><h2>Administrar</h2></div></div>{SECCIONES.slice(1).map((item) => <button className="quick-link" key={item.id} onClick={() => cambiarSeccion(item.id)}><span className="nav-icon">{item.icono}</span><span>{item.etiqueta}</span><b>→</b></button>)}<div className="report-hint"><span className="mini-lock">▤</span><span>Reportes estarán disponibles<br />en una próxima entrega.</span></div></section>
              </div>
            </section>
          ) : seccion === 'prestadores' ? (
            <Prestadores cliente={cliente} refresco={refresco} />
          ) : seccion === 'ofertas' ? (
            <Ofertas cliente={cliente} refresco={refresco} />
          ) : seccion === 'aportes' ? (
            <Aportes cliente={cliente} refresco={refresco} />
          ) : (
            <section>
              <div className="page-heading list-heading">
                <div><p className="eyebrow">GESTIÓN DE {seccion.toUpperCase()}</p><h1>{TITULOS[seccion]}</h1><p className="muted">{seccion === 'cuentas' ? 'Consulta el estado de las cuentas registradas.' : seccion === 'lugares' ? 'Controla la visibilidad de los lugares del catálogo.' : 'Consulta los itinerarios guardados por la comunidad.'}</p></div>
                <span className="readonly-badge">● Solo administración</span>
              </div>
              <section className="panel-card data-panel">
                <div className="table-toolbar">
                  <div className="search-wrap"><span aria-hidden="true">⌕</span><input aria-label="Buscar" placeholder={seccion === 'itinerarios' ? 'La búsqueda no está disponible' : seccion === 'cuentas' ? 'Buscar por nombre o correo' : 'Buscar por lugar, categoría o municipio'} value={busqueda} disabled={seccion === 'itinerarios'} onChange={(event) => setBusqueda(event.target.value)} /></div>
                  {seccion === 'cuentas' && <select aria-label="Filtrar por estado" value={filtros.estado ?? ''} onChange={(event) => { setPagina(1); setFiltros({ ...filtros, estado: event.target.value || undefined }); }}><option value="">Todos los estados</option><option value="activa">Activas</option><option value="suspendida">Suspendidas</option><option value="bloqueada">Bloqueadas</option></select>}
                  {seccion === 'lugares' && <select aria-label="Filtrar por visibilidad" value={filtros.activo ?? ''} onChange={(event) => { setPagina(1); setFiltros({ ...filtros, activo: event.target.value || undefined }); }}><option value="">Todos los lugares</option><option value="true">Visibles</option><option value="false">Ocultos</option></select>}
                  {seccion === 'lugares' && <select aria-label="Filtrar por origen del dato" value={filtros.esEjemplo ?? ''} onChange={(event) => { setPagina(1); setFiltros({ ...filtros, esEjemplo: event.target.value || undefined }); }}><option value="">Datos reales y de ejemplo</option><option value="false">Datos reales</option><option value="true">Datos de ejemplo</option></select>}
                  {seccion === 'lugares' && <input aria-label="Filtrar por destino" inputMode="numeric" placeholder="Destino (ID)" value={filtros.destinoId ?? ''} onChange={(event) => { const valor = event.target.value.replace(/\D/g, ''); setPagina(1); setFiltros({ ...filtros, destinoId: valor || undefined }); }} />}
                  <button className="button subtle refresh-list" onClick={() => void cargarLista()}><span aria-hidden="true">⟳</span> Actualizar lista</button>
                </div>
                {errorLista && <div className="notice error table-error" role="alert">{errorLista}<button className="text-button" onClick={() => void cargarLista()}>Reintentar</button></div>}
                <div className="table-scroll">
                  <table>
                    <thead><tr>{seccion === 'cuentas' ? <><th>CUENTA</th><th>ROL</th><th>ESTADO</th><th>REGISTRO</th></> : seccion === 'lugares' ? <><th>LUGAR</th><th>CATEGORÍA</th><th>COSTO PROMEDIO</th><th>DATOS</th><th>VISIBILIDAD</th><th>ACCIÓN</th></> : <><th>ITINERARIO</th><th>PROPIETARIO</th><th>DESTINO</th><th>FECHA DEL VIAJE</th><th>COSTO</th></>}</tr></thead>
                    <tbody>
                      {cargandoLista && !paginaVisible ? <tr><td className="loading-cell" colSpan={6}>Cargando datos…</td></tr> : null}
                      {cuentaActivo?.data.map((cuenta) => <tr key={cuenta.id}><td><div className="person-cell"><span className="avatar pale">{cuenta.nombre.slice(0, 1).toUpperCase()}</span><div><strong>{cuenta.nombre}</strong><small>{cuenta.correo}</small></div></div></td><td><span className="role-pill">{cuenta.roles.join(', ')}</span></td><td><Status activo={cuenta.estado === 'activa'} etiqueta={cuenta.estado} /></td><td>{fechaCorta(cuenta.fechaRegistro)}</td></tr>)}
                      {poiActivo?.data.map((poi) => <tr key={poi.id}><td><div className="place-cell"><span className="place-symbol">⌖</span><div><strong>{poi.nombre}</strong><small>{poi.ubicacion.lat.toFixed(3)}, {poi.ubicacion.lng.toFixed(3)}</small></div></div></td><td>{poi.categoria.nombre}</td><td>{moneda(poi.costoPromedio)}</td><td><span className="role-pill">{poi.esEjemplo ? 'Ejemplo' : 'Real'}</span><small className="block-sub">Destino {poi.destinoId}</small></td><td><Status activo={poi.activo} etiqueta={poi.activo ? 'Visible' : 'Oculto'} /></td><td><button className={`action-link ${poi.activo ? 'danger-link' : ''}`} onClick={() => void cambiarEstadoPoi(poi)}>{poi.activo ? 'Ocultar' : 'Reactivar'}<span aria-hidden="true"> →</span></button></td></tr>)}
                      {viajeActivo?.data.map((viaje) => <tr key={viaje.id}><td><strong>{viaje.titulo || 'Itinerario sin título'}</strong><small className="block-sub">{viaje.dias} {viaje.dias === 1 ? 'día' : 'días'} · {Math.round(viaje.duracionTotalMin / 60)} h</small></td><td><div className="owner-cell">{viaje.propietario.nombre}<small>{viaje.propietario.correo}</small></div></td><td>{viaje.municipio.nombre}</td><td>{fechaCorta(viaje.fechaViaje)}</td><td>{moneda(viaje.costoTotalMxn)}</td></tr>)}
                      {paginaVisible?.data.length === 0 && !cargandoLista && <tr><td className="empty-cell" colSpan={6}><span className="empty-icon">⌕</span><strong>No hay resultados</strong><small>Prueba cambiando los filtros o la búsqueda.</small></td></tr>}
                      {cargandoLista && paginaVisible?.data.length ? <tr><td className="loading-overlay" colSpan={6}>Actualizando lista…</td></tr> : null}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer"><span>{paginaVisible ? `Mostrando ${paginaVisible.data.length ? (pagina - 1) * POR_PAGINA + 1 : 0}–${Math.min(pagina * POR_PAGINA, paginaVisible.meta.total)} de ${paginaVisible.meta.total}` : 'Sin datos cargados'}</span><div className="pagination"><button aria-label="Página anterior" disabled={pagina <= 1 || cargandoLista} onClick={() => setPagina((previa) => previa - 1)}>←</button><span>Página <strong>{pagina}</strong> de {paginaVisible ? totalPaginas(paginaVisible.meta.total) : 1}</span><button aria-label="Página siguiente" disabled={!paginaVisible || pagina >= totalPaginas(paginaVisible.meta.total) || cargandoLista} onClick={() => setPagina((previa) => previa + 1)}>→</button></div></div>
              </section>
              <p className="list-footnote"><span className="dot green" /> La lista se actualiza al cambiar filtros o solicitar una actualización. No se realizan acciones destructivas masivas.</p>
            </section>
          )}
          <footer className="app-footer"><span>© 2026 Trekko · Panel administrativo</span><span>Fase 1 <b>·</b> Vista previa</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
