import { useLocalSearchParams, useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { FormularioLugar } from '@/features/prestador/components/FormularioLugar';
import { useLugar } from '@/features/prestador/hooks/useLugar';
import { useOpcionesCatalogo } from '@/features/prestador/hooks/useOpcionesCatalogo';
import { horarioAEditor } from '@/features/prestador/services/horario-editor';
import { datosLugarDesde } from '@/features/prestador/services/lugar-form';
import { RUTAS_PRESTADOR, TIPO_BANNER } from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Pantalla,
} from '@/shared/ui';

/** Edición de un lugar (PATCH /lugares/:id). */
export default function PantallaEditarLugar() {
  const router = useRouter();
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const lugarId = id ?? '';
  const {
    lugar,
    cargando,
    errorCarga,
    sinNegocio,
    noEncontrado,
    guardando,
    errorGuardar,
    errores,
    guardar,
    recargar,
  } = useLugar({ lugarId });
  const { categorias, municipios } = useOpcionesCatalogo();

  const guardarLugar = async (datos: Parameters<typeof guardar>[0]) => {
    const actualizado = await guardar(datos);
    if (actualizado) {
      router.replace(RUTAS_PRESTADOR.negocio);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.lugar.tituloEditar')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.lugar.cargando')} /> : null}

      {!cargando && errorCarga === null && (sinNegocio || noEncontrado) ? (
        <>
          <EstadoVacio
            mensaje={t('prestador.lugar.sinNegocioDetalle')}
            titulo={t('prestador.lugar.sinNegocio')}
          />
          <Boton
            etiqueta={t('prestador.negocio.titulo')}
            onPress={() => router.replace(RUTAS_PRESTADOR.negocio)}
          />
        </>
      ) : null}

      {!cargando && errorCarga === null && lugar !== null ? (
        <FormularioLugar
          categorias={categorias}
          error={errorGuardar}
          errores={errores}
          etiquetaGuardando={t('prestador.lugar.guardando')}
          etiquetaGuardar={t('prestador.lugar.guardar')}
          guardando={guardando}
          inicial={datosLugarDesde(lugar, horarioAEditor(lugar.horario))}
          municipios={municipios}
          onGuardar={(datos) => void guardarLugar(datos)}
        />
      ) : null}
    </Pantalla>
  );
}
