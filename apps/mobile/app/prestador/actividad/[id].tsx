import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { FormularioActividad } from '@/features/prestador/components/FormularioActividad';
import { useActividad } from '@/features/prestador/hooks/useActividad';
import { actividadDesde } from '@/features/prestador/services/actividad-form';
import type { DatosActividadForm } from '@/features/prestador/services/actividades.service';
import {
  RUTAS_PRESTADOR,
  TIPO_BANNER,
  VARIANTE,
} from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Pantalla,
} from '@/shared/ui';

/** Edición de una actividad (PATCH /actividades/:id). */
export default function PantallaEditarActividad() {
  const router = useRouter();
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const actividadId = id ?? '';
  const {
    actividad,
    lugares,
    servicios,
    cargando,
    sinPerfil,
    noEncontrado,
    errorCarga,
    guardando,
    eliminando,
    errorGuardar,
    errores,
    guardar,
    eliminar,
    recargar,
  } = useActividad({ actividadId });
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);

  const guardarActividad = async (datos: DatosActividadForm) => {
    const actualizada = await guardar(datos);
    if (actualizada) {
      router.replace(RUTAS_PRESTADOR.actividades);
    }
  };

  const borrar = async () => {
    if (!confirmandoBorrado) {
      setConfirmandoBorrado(true);
      return;
    }
    const eliminada = await eliminar();
    if (eliminada) {
      router.replace(RUTAS_PRESTADOR.actividades);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.actividad.tituloEditar')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.actividad.cargando')} /> : null}

      {!cargando && (sinPerfil || noEncontrado) ? (
        <>
          <EstadoVacio
            mensaje={t('prestador.errores.noEncontrado')}
            titulo={t('prestador.actividad.titulo')}
          />
          <Boton
            etiqueta={t('prestador.actividad.titulo')}
            onPress={() => router.replace(RUTAS_PRESTADOR.actividades)}
            variante={VARIANTE.secundario}
          />
        </>
      ) : null}

      {!cargando && actividad !== null ? (
        <View style={estilos.contenedor}>
          <FormularioActividad
            error={errorGuardar}
            errores={errores}
            etiquetaGuardando={t('prestador.actividad.guardando')}
            etiquetaGuardar={t('prestador.actividad.guardar')}
            guardando={guardando}
            inicial={actividadDesde(actividad)}
            lugares={lugares}
            onGuardar={(datos) => void guardarActividad(datos)}
            servicios={servicios}
          />
          <Boton
            cargando={eliminando}
            etiqueta={
              confirmandoBorrado
                ? t('prestador.actividad.confirmarEliminar')
                : t('prestador.actividad.eliminar')
            }
            onPress={() => void borrar()}
            variante={VARIANTE.danger}
          />
        </View>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.lg,
  },
});
