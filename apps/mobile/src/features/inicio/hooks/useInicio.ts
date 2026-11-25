/**
 * Orquestación de Inicio (FRONT-04 tarea 2): filtros, lista local, catálogos
 * auxiliares y conectividad. La pantalla solo consume este hook.
 */
import { useEffect, useMemo, useState } from 'react';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { useConectividad } from '@/core/conectividad/use-conectividad';

import { hayFiltros } from '@/features/catalogo/filtros';
import { useFiltros } from '@/features/catalogo/hooks/useFiltros';
import { usePois } from '@/features/catalogo/hooks/usePois';
import {
  catalogoService,
  type ServicioCatalogo,
} from '@/features/catalogo/services/catalogo.service';

export interface OpcionesUseInicio {
  /** Solo para pruebas: sustituye al servicio real. */
  servicio?: ServicioCatalogo;
  /** Solo para pruebas: evita depender de NetInfo. */
  conectado?: boolean | null;
}

/** Categorías de respaldo derivadas de los POIs si el catálogo no se ha bajado. */
function categoriasDeLosPois(
  pois: readonly { categoria: { id: number; slug: string; nombre: string } }[],
): CategoriaPublica[] {
  const mapa = new Map<string, CategoriaPublica>();
  for (const poi of pois) {
    if (!mapa.has(poi.categoria.slug)) {
      mapa.set(poi.categoria.slug, {
        id: poi.categoria.id,
        slug: poi.categoria.slug,
        nombre: poi.categoria.nombre,
        tipoGasto: 'otro',
        icono: null,
      });
    }
  }
  return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export function useInicio(opciones: OpcionesUseInicio = {}) {
  const servicio = opciones.servicio ?? catalogoService;
  const red = useConectividad();
  const conectado = opciones.conectado !== undefined ? opciones.conectado : red.conectado;

  const { filtros, cambiar, alternarCategoria, limpiar } = useFiltros();
  const lista = usePois(filtros, { servicio, conectado });

  const [categorias, setCategorias] = useState<CategoriaPublica[]>([]);
  const [municipios, setMunicipios] = useState<MunicipioPublico[]>([]);

  useEffect(() => {
    let vigente = true;

    void (async () => {
      try {
        const [categoriasLocales, municipiosLocales] = await Promise.all([
          servicio.obtenerCategorias(),
          servicio.obtenerMunicipios(),
        ]);
        if (vigente) {
          setCategorias(categoriasLocales);
          setMunicipios(municipiosLocales);
        }
      } catch {
        // Sin catálogos auxiliares la pantalla sigue funcionando con los POIs.
      }
    })();

    return () => {
      vigente = false;
    };
  }, [servicio]);

  const categoriasVisibles = useMemo(
    () => (categorias.length > 0 ? categorias : categoriasDeLosPois(lista.todos)),
    [categorias, lista.todos],
  );

  return {
    ...lista,
    filtros,
    cambiarFiltros: cambiar,
    alternarCategoria,
    limpiarFiltros: limpiar,
    categorias: categoriasVisibles,
    municipios,
    conectado,
    hayFiltrosActivos: hayFiltros(filtros),
  };
}
