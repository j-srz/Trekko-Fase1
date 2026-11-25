/**
 * Formulario y generación de itinerarios (FRONT-06 tarea 1).
 *
 * Valida en cliente, elige E-12 o el núcleo local y conserva el resultado para
 * pintarlo. La pantalla solo consume este hook.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';

import { mensajeErrorItinerarios } from '../services/errores-itinerarios';
import {
  itinerariosService,
  type ServicioItinerarios,
} from '../services/itinerarios.service';
import type {
  ErroresFormulario,
  ResultadoGeneracion,
  ValoresFormulario,
} from '../types';
import {
  construirParametros,
  fechaLocalHoy,
  validarFormulario,
  VALORES_INICIALES,
} from '../validacion';

export interface OpcionesUseGenerarItinerario {
  /** Solo para pruebas: sustituye el servicio real. */
  servicio?: ServicioItinerarios;
  /** `true` = red confirmada; `null` = aún no se sabe. */
  conectado?: boolean | null;
  /** Solo para pruebas: fecha de referencia para "no pasada". */
  hoy?: string;
}

export interface EstadoUseGenerarItinerario {
  valores: ValoresFormulario;
  errores: ErroresFormulario;
  municipios: MunicipioPublico[];
  categorias: CategoriaPublica[];
  cargandoCatalogos: boolean;
  generando: boolean;
  resultado: ResultadoGeneracion | null;
  error: string | null;
  catalogosVacios: boolean;
  cambiar: (parcial: Partial<ValoresFormulario>) => void;
  alternarInteres: (slug: string) => void;
  generar: () => Promise<ResultadoGeneracion | null>;
  dividirEnDosDias: () => Promise<ResultadoGeneracion | null>;
  editar: () => void;
  recargarCatalogos: () => Promise<void>;
}

export function useGenerarItinerario(
  opciones: OpcionesUseGenerarItinerario = {},
): EstadoUseGenerarItinerario {
  const servicio = opciones.servicio ?? itinerariosService;
  const red = useConectividad();
  const conectado = opciones.conectado !== undefined ? opciones.conectado : red.conectado;
  const hoy = opciones.hoy ?? fechaLocalHoy();

  const [valores, setValores] = useState<ValoresFormulario>(() => ({
    ...VALORES_INICIALES,
    fecha: hoy,
  }));
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [municipios, setMunicipios] = useState<MunicipioPublico[]>([]);
  const [categorias, setCategorias] = useState<CategoriaPublica[]>([]);
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoGeneracion | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Evita que dos toques rápidos generen dos peticiones y dos resultados.
  const enCurso = useRef(false);

  const cargarCatalogos = useCallback(async () => {
    setCargandoCatalogos(true);
    try {
      const [municipiosLocales, categoriasLocales] = await Promise.all([
        servicio.obtenerMunicipios(),
        servicio.obtenerCategorias(),
      ]);
      setMunicipios(municipiosLocales);
      setCategorias(categoriasLocales);
      setValores((actuales) => {
        if (actuales.municipioId !== null || municipiosLocales.length === 0) {
          return actuales;
        }
        return { ...actuales, municipioId: municipiosLocales[0]?.id ?? null };
      });
      setError(null);
    } catch {
      setError(t('itinerarios.validacion.catalogoVacio'));
    } finally {
      setCargandoCatalogos(false);
    }
  }, [servicio]);

  useEffect(() => {
    let vigente = true;
    void (async () => {
      try {
        const [municipiosLocales, categoriasLocales] = await Promise.all([
          servicio.obtenerMunicipios(),
          servicio.obtenerCategorias(),
        ]);
        if (!vigente) {
          return;
        }
        setMunicipios(municipiosLocales);
        setCategorias(categoriasLocales);
        setValores((actuales) => {
          if (actuales.municipioId !== null || municipiosLocales.length === 0) {
            return actuales;
          }
          return { ...actuales, municipioId: municipiosLocales[0]?.id ?? null };
        });
      } catch {
        if (vigente) {
          setError(t('itinerarios.validacion.catalogoVacio'));
        }
      } finally {
        if (vigente) {
          setCargandoCatalogos(false);
        }
      }
    })();

    return () => {
      vigente = false;
    };
  }, [servicio]);

  const cambiar = useCallback((parcial: Partial<ValoresFormulario>) => {
    setValores((actuales) => ({ ...actuales, ...parcial }));
    setErrores((actuales) => {
      const siguientes = { ...actuales };
      for (const clave of Object.keys(parcial)) {
        delete siguientes[clave as keyof ErroresFormulario];
      }
      return siguientes;
    });
  }, []);

  const alternarInteres = useCallback((slug: string) => {
    setValores((actuales) => {
      const incluye = actuales.intereses.includes(slug);
      return {
        ...actuales,
        intereses: incluye
          ? actuales.intereses.filter((item) => item !== slug)
          : [...actuales.intereses, slug],
      };
    });
  }, []);

  const generarCon = useCallback(
    async (overrides: Partial<ValoresFormulario>): Promise<ResultadoGeneracion | null> => {
      if (enCurso.current) {
        return null;
      }

      const valoresFinales = { ...valores, ...overrides };
      const erroresLocales = validarFormulario(valoresFinales, hoy);
      setErrores(erroresLocales);
      if (Object.keys(erroresLocales).length > 0) {
        return null;
      }

      setValores(valoresFinales);
      enCurso.current = true;
      setGenerando(true);
      setError(null);
      try {
        const parametros = construirParametros(valoresFinales);
        const generado = await servicio.generar(parametros, conectado);
        setResultado(generado);
        return generado;
      } catch (fallo) {
        setError(mensajeErrorItinerarios(fallo));
        return null;
      } finally {
        enCurso.current = false;
        setGenerando(false);
      }
    },
    [conectado, hoy, servicio, valores],
  );

  const generar = useCallback((): Promise<ResultadoGeneracion | null> => {
    return generarCon({});
  }, [generarCon]);

  const dividirEnDosDias = useCallback((): Promise<ResultadoGeneracion | null> => {
    return generarCon({ permitirDividirDias: true });
  }, [generarCon]);

  const editar = useCallback(() => {
    setResultado(null);
    setError(null);
  }, []);

  const catalogosVacios = useMemo(
    () => !cargandoCatalogos && (municipios.length === 0 || categorias.length === 0),
    [cargandoCatalogos, categorias.length, municipios.length],
  );

  return {
    valores,
    errores,
    municipios,
    categorias,
    cargandoCatalogos,
    generando,
    resultado,
    error,
    catalogosVacios,
    cambiar,
    alternarInteres,
    generar,
    dividirEnDosDias,
    editar,
    recargarCatalogos: cargarCatalogos,
  };
}
