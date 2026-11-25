/**
 * Datos del mapa (FRONT-05 tarea 4, flujo de Figura 7).
 *
 * 1. Pinta primero los POIs de la caché local dentro del radio.
 * 2. Si hay red, consulta E-08 con origen, radio y filtros (paginado).
 * 3. El servicio hace upsert local y la suscripción observable refresca pines.
 *
 * La ubicación solo se usa como origen y para calcular distancia local; nunca
 * se persiste ni se envía a otro endpoint.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type {
  CategoriaPublica,
  MunicipioPublico,
  PuntoGeo,
} from '@trekko/contracts';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import {
  catalogoService,
  type ServicioCatalogo,
} from '@/features/catalogo/services/catalogo.service';
import { esErrorDeRed } from '@/features/catalogo/services/errores-catalogo';
import type { PoiVista } from '@/features/catalogo/types';

import {
  cercaniaService,
  filtrarPoisMapa,
  municipioMasCercano,
  type ConsultaCercanos,
  type ResultadoCercanos,
} from '../services/cercania.service';
import {
  FILTROS_MAPA_INICIALES,
  type FiltrosMapa,
  type OrigenMapa,
  type PoiMapa,
} from '../types';

/** Puerto de cercanía para inyectar un doble en las pruebas. */
export interface PuertoCercania {
  buscarCercanos(consulta: ConsultaCercanos): Promise<ResultadoCercanos>;
}

export interface OpcionesUsePoisCercanos {
  /** Solo para pruebas: sustituye al servicio del catálogo. */
  servicioCatalogo?: ServicioCatalogo;
  /** Solo para pruebas: sustituye al servicio de cercanía. */
  servicioCercania?: PuertoCercania;
  /** `true` = red confirmada; `null` = aún no se sabe. */
  conectado?: boolean | null;
  /** Posición real del usuario; `null` = permiso no concedido. */
  ubicacion?: PuntoGeo | null;
  /** Solo para pruebas: instante con el que se evalúa «Abierto ahora». */
  ahora?: Date;
  filtrosIniciales?: Partial<FiltrosMapa>;
}

export interface EstadoUsePoisCercanos {
  pois: PoiMapa[];
  todos: PoiVista[];
  categorias: CategoriaPublica[];
  municipios: MunicipioPublico[];
  municipioActivo: MunicipioPublico | null;
  filtros: FiltrosMapa;
  origen: OrigenMapa | null;
  cargando: boolean;
  actualizando: boolean;
  error: string | null;
  conectado: boolean | null;
  cambiarFiltros: (parcial: Partial<FiltrosMapa>) => void;
  alternarCategoria: (slug: string) => void;
  seleccionarMunicipio: (id: number | null) => void;
  limpiarFiltros: () => void;
  actualizar: () => Promise<void>;
}

function municipioPorDefecto(municipios: MunicipioPublico[]): MunicipioPublico | null {
  return (
    municipios.find((municipio) => municipio.clave === 'aguascalientes') ??
    municipios[0] ??
    null
  );
}

export function usePoisCercanos(
  opciones: OpcionesUsePoisCercanos = {},
): EstadoUsePoisCercanos {
  const servicioCatalogo = opciones.servicioCatalogo ?? catalogoService;
  const servicioCercania = opciones.servicioCercania ?? cercaniaService;
  const red = useConectividad();
  const conectado = opciones.conectado !== undefined ? opciones.conectado : red.conectado;
  const ubicacion = opciones.ubicacion ?? null;
  const ahora = opciones.ahora;

  const [todos, setTodos] = useState<PoiVista[]>([]);
  const [categorias, setCategorias] = useState<CategoriaPublica[]>([]);
  const [municipios, setMunicipios] = useState<MunicipioPublico[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filtros, setFiltros] = useState<FiltrosMapa>(() => ({
    ...FILTROS_MAPA_INICIALES,
    ...opciones.filtrosIniciales,
  }));

  const secuencia = useRef(0);

  const cambiarFiltros = useCallback((parcial: Partial<FiltrosMapa>) => {
    setFiltros((actuales) => ({ ...actuales, ...parcial }));
  }, []);

  const alternarCategoria = useCallback((slug: string) => {
    setFiltros((actuales) => {
      const activa = actuales.categorias.includes(slug);
      return {
        ...actuales,
        categorias: activa
          ? actuales.categorias.filter((categoria) => categoria !== slug)
          : [...actuales.categorias, slug],
      };
    });
  }, []);

  const seleccionarMunicipio = useCallback((id: number | null) => {
    setFiltros((actuales) => ({ ...actuales, municipioId: id }));
  }, []);

  const limpiarFiltros = useCallback(() => {
    setFiltros({ ...FILTROS_MAPA_INICIALES, categorias: [] });
  }, []);

  // Catálogos auxiliares (categorías y municipios) desde la caché local.
  useEffect(() => {
    let vigente = true;

    void (async () => {
      try {
        const [categoriasLocales, municipiosLocales] = await Promise.all([
          servicioCatalogo.obtenerCategorias(),
          servicioCatalogo.obtenerMunicipios(),
        ]);
        if (vigente) {
          setCategorias(categoriasLocales);
          setMunicipios(municipiosLocales);
        }
      } catch {
        // Sin catálogos auxiliares el mapa sigue con los POIs cacheados.
      }
    })();

    return () => {
      vigente = false;
    };
  }, [servicioCatalogo]);

  // Suscripción a la caché local: los pines aparecen sin esperar red.
  useEffect(() => {
    let activo = true;
    let cancelar = (): void => undefined;

    const tarea = setTimeout(() => {
      try {
        cancelar = servicioCatalogo.observarPois((lista) => {
          if (!activo) {
            return;
          }
          setTodos(lista);
          setCargando(false);
        });
      } catch {
        setCargando(false);
        setError(t('comun.errorDetalle'));
      }
    }, 0);

    return () => {
      activo = false;
      clearTimeout(tarea);
      cancelar();
    };
  }, [servicioCatalogo]);

  const municipioAutomatico = useMemo(() => {
    if (municipios.length === 0) {
      return null;
    }
    if (ubicacion !== null) {
      return municipioMasCercano(municipios, ubicacion) ?? municipioPorDefecto(municipios);
    }
    return municipioPorDefecto(municipios);
  }, [municipios, ubicacion]);

  const municipioActivo = useMemo(() => {
    if (filtros.municipioId === null) {
      return municipioAutomatico;
    }
    return (
      municipios.find((municipio) => municipio.id === filtros.municipioId) ??
      municipioAutomatico
    );
  }, [filtros.municipioId, municipioAutomatico, municipios]);

  const origen = useMemo<OrigenMapa | null>(() => {
    if (filtros.municipioId !== null && municipioActivo !== null) {
      return {
        tipo: 'municipio',
        municipioId: municipioActivo.id,
        lat: municipioActivo.centroide.lat,
        lng: municipioActivo.centroide.lng,
        nombre: municipioActivo.nombre,
      };
    }

    if (ubicacion !== null) {
      return { tipo: 'usuario', lat: ubicacion.lat, lng: ubicacion.lng };
    }

    if (municipioActivo !== null) {
      return {
        tipo: 'municipio',
        municipioId: municipioActivo.id,
        lat: municipioActivo.centroide.lat,
        lng: municipioActivo.centroide.lng,
        nombre: municipioActivo.nombre,
      };
    }

    return null;
  }, [filtros.municipioId, municipioActivo, ubicacion]);

  const pois = useMemo(
    () =>
      filtrarPoisMapa(
        todos,
        filtros,
        origen,
        ahora === undefined ? new Date() : new Date(ahora.getTime()),
      ),
    [ahora, filtros, origen, todos],
  );

  const origenLat = origen?.lat ?? null;
  const origenLng = origen?.lng ?? null;
  const ahoraMs = ahora?.getTime() ?? null;

  const actualizar = useCallback(async () => {
    if (origenLat === null || origenLng === null) {
      return;
    }

    const actual = secuencia.current + 1;
    secuencia.current = actual;
    setActualizando(true);

    try {
      await servicioCercania.buscarCercanos({
        origen: { lat: origenLat, lng: origenLng },
        radioM: filtros.radioM,
        categorias: filtros.categorias,
        municipioId: filtros.municipioId,
        soloAbiertos: filtros.soloAbiertos,
        ahora: ahoraMs === null ? new Date() : new Date(ahoraMs),
      });
      if (secuencia.current === actual) {
        setError(null);
      }
    } catch (fallo) {
      if (secuencia.current !== actual) {
        return;
      }
      // Sin red el banner de conexión ya explica la situación y los pines
      // guardados siguen visibles; no se duplica el aviso.
      setError(esErrorDeRed(fallo) ? null : t('mapa.errorMensaje'));
    } finally {
      if (secuencia.current === actual) {
        setActualizando(false);
      }
    }
  }, [ahoraMs, filtros, origenLat, origenLng, servicioCercania]);

  // Refresco remoto solo con red confirmada; se difiere un tick para no
  // encadenar renders durante el montaje (FRONT-04).
  useEffect(() => {
    if (conectado !== true || origenLat === null) {
      return;
    }
    const tarea = setTimeout(() => {
      void actualizar();
    }, 0);
    return () => clearTimeout(tarea);
  }, [actualizar, conectado, origenLat]);

  return {
    pois,
    todos,
    categorias,
    municipios,
    municipioActivo,
    filtros,
    origen,
    cargando,
    actualizando,
    error,
    conectado,
    cambiarFiltros,
    alternarCategoria,
    seleccionarMunicipio,
    limpiarFiltros,
    actualizar,
  };
}
