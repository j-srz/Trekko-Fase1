/**
 * Estado de los filtros de Inicio (FRONT-04 tarea 2).
 */
import { useCallback, useState } from 'react';

import { FILTROS_INICIALES, type FiltrosPoi } from '../types';

export interface EstadoUseFiltros {
  filtros: FiltrosPoi;
  cambiar: (parcial: Partial<FiltrosPoi>) => void;
  alternarCategoria: (slug: string) => void;
  limpiar: () => void;
}

export function useFiltros(inicial: FiltrosPoi = FILTROS_INICIALES): EstadoUseFiltros {
  const [filtros, setFiltros] = useState<FiltrosPoi>(inicial);

  const cambiar = useCallback((parcial: Partial<FiltrosPoi>) => {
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

  const limpiar = useCallback(() => {
    setFiltros({ ...FILTROS_INICIALES, categorias: [] });
  }, []);

  return { filtros, cambiar, alternarCategoria, limpiar };
}
