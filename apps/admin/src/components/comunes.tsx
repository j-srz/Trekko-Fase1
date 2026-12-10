/** Utilidades y piezas compartidas por las secciones del panel. */

export function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
}

export function fechaCorta(valor: string): string {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(`${valor}T12:00:00`) : new Date(valor);
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' }).format(fecha);
}

export function moneda(valor: number, decimales = 0): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: decimales,
  }).format(valor);
}

export function Status({ activo, etiqueta }: { activo: boolean; etiqueta: string }) {
  return <span className={`status-pill ${activo ? 'is-active' : 'is-muted'}`}><span className="dot" />{etiqueta}</span>;
}

export function MetricCard({ titulo, valor, nota, icono, color }: { titulo: string; valor?: number; nota: string; icono: string; color: string }) {
  return <div className="metric-card"><div className="metric-top"><span className={`metric-icon ${color}`}>{icono}</span><span className="metric-tag">En vivo</span></div><div className="metric-value">{valor === undefined ? <span className="skeleton-value">—</span> : valor.toLocaleString('es-MX')}</div><div className="metric-title">{titulo}</div><p className="metric-note">{nota}</p></div>;
}

export function PieDeTabla({ pagina, porPagina, total, cargando, onPagina }: {
  pagina: number;
  porPagina: number;
  total: number | null;
  cargando: boolean;
  onPagina: (pagina: number) => void;
}) {
  const totalPaginas = total === null ? 1 : Math.max(1, Math.ceil(total / porPagina));
  const visibles = total === null ? 0 : Math.min(porPagina, Math.max(0, total - (pagina - 1) * porPagina));
  return (
    <div className="table-footer">
      <span>
        {total === null
          ? 'Sin datos cargados'
          : `Mostrando ${visibles ? (pagina - 1) * porPagina + 1 : 0}–${Math.min(pagina * porPagina, total)} de ${total}`}
      </span>
      <div className="pagination">
        <button aria-label="Página anterior" disabled={pagina <= 1 || cargando} onClick={() => onPagina(pagina - 1)}>←</button>
        <span>Página <strong>{pagina}</strong> de {totalPaginas}</span>
        <button aria-label="Página siguiente" disabled={total === null || pagina >= totalPaginas || cargando} onClick={() => onPagina(pagina + 1)}>→</button>
      </div>
    </div>
  );
}
