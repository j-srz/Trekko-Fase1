/**
 * Categorías y municipios para los formularios del prestador.
 *
 * Se leen de la caché local del catálogo (FRONT-02/04): son datos de
 * referencia que ya descarga la app, no entidades del panel. Si la caché está
 * vacía, los formularios muestran una ayuda para conectarse una vez.
 */
import { useEffect, useState } from 'react';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { catalogoService, type ServicioCatalogo } from '@/features/catalogo/services/catalogo.service';

export interface OpcionesUseOpcionesCatalogo {
  servicio?: Pick<ServicioCatalogo, 'obtenerCategorias' | 'obtenerMunicipios'>;
}

export interface EstadoUseOpcionesCatalogo {
  categorias: CategoriaPublica[];
  municipios: MunicipioPublico[];
  cargando: boolean;
}

export function useOpcionesCatalogo(
  opciones: OpcionesUseOpcionesCatalogo = {},
): EstadoUseOpcionesCatalogo {
  const servicio = opciones.servicio ?? catalogoService;
  const [categorias, setCategorias] = useState<CategoriaPublica[]>([]);
  const [municipios, setMunicipios] = useState<MunicipioPublico[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    void (async () => {
      try {
        const [cats, munis] = await Promise.all([
          servicio.obtenerCategorias(),
          servicio.obtenerMunicipios(),
        ]);
        if (vigente) {
          setCategorias(cats);
          setMunicipios(munis);
        }
      } catch {
        // Sin catálogo local los formularios muestran la ayuda para conectarse.
      } finally {
        if (vigente) {
          setCargando(false);
        }
      }
    })();
    return () => {
      vigente = false;
    };
  }, [servicio]);

  return { categorias, municipios, cargando };
}
