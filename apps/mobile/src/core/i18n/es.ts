/**
 * Todas las cadenas visibles de la app (01 §4: i18n en `src/core/i18n/es.ts`).
 * Prohibido escribir texto literal en pantallas: usa `t('grupo.clave')`.
 */
export const cadenas = {
  app: {
    nombre: 'Trekko',
  },
  permisos: {
    ubicacion:
      'Trekko usa tu ubicación solo mientras usas la app, para mostrarte lugares y rutas cercanas.',
  },
  pestanas: {
    inicio: 'Inicio',
    grupos: 'Grupos',
    mapa: 'Mapa',
    perfil: 'Perfil',
  },
  inicio: {
    mensaje: 'Aquí verás lugares, negocios y rutas cerca de ti.',
  },
  grupos: {
    mensaje: 'Organiza viajes con otras personas y comparte el itinerario.',
  },
  mapa: {
    mensaje: 'Explora el mapa y descubre qué hay a tu alrededor.',
  },
  perfil: {
    mensaje: 'Gestiona tu cuenta, tus rutas guardadas y tus logros.',
  },
  comun: {
    cargando: 'Cargando…',
    reintentar: 'Reintentar',
    sinConexion: 'Sin conexión',
    sinConexionDetalle: 'Revisa tu red. Mientras tanto verás la información guardada.',
    error: 'Algo salió mal',
    errorDetalle: 'Inténtalo de nuevo en unos momentos.',
    vacio: 'Todavía no hay nada aquí',
    vacioDetalle: 'Cuando haya contenido, aparecerá en esta pantalla.',
    errorDeCampo: 'Revisa este campo',
  },
} as const;

type Hojas<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Hojas<T[K]>}`;
}[keyof T & string];

/** Claves válidas con autocompletado (`'pestanas.inicio'`, …). */
export type ClaveCadena = Hojas<typeof cadenas>;

function buscar(clave: string): unknown {
  return clave
    .split('.')
    .reduce<unknown>(
      (nodo, parte) =>
        typeof nodo === 'object' && nodo !== null
          ? (nodo as Record<string, unknown>)[parte]
          : undefined,
      cadenas,
    );
}

/** Devuelve la cadena de la clave dada. */
export function t(clave: ClaveCadena): string {
  const valor = buscar(clave);
  return typeof valor === 'string' ? valor : clave;
}
