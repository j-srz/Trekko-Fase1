import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { FormularioServicio } from '@/features/prestador/components/FormularioServicio';
import { useServicio } from '@/features/prestador/hooks/useServicio';
import type { DatosServicioForm } from '@/features/prestador/services/servicios.service';
import { servicioDesde } from '@/features/prestador/services/servicio-form';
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

/** Edición de un servicio (PATCH /servicios/:id). */
export default function PantallaEditarServicio() {
  const router = useRouter();
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const servicioId = id ?? '';
  const {
    servicio,
    lugares,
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
  } = useServicio({ servicioId });
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);

  const guardarServicio = async (datos: DatosServicioForm) => {
    const actualizado = await guardar(datos);
    if (actualizado) {
      router.replace(RUTAS_PRESTADOR.servicios);
    }
  };

  const borrar = async () => {
    if (!confirmandoBorrado) {
      setConfirmandoBorrado(true);
      return;
    }
    const eliminado = await eliminar();
    if (eliminado) {
      router.replace(RUTAS_PRESTADOR.servicios);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.servicio.tituloEditar')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.servicio.cargando')} /> : null}

      {!cargando && (sinPerfil || noEncontrado) ? (
        <>
          <EstadoVacio
            mensaje={t('prestador.errores.noEncontrado')}
            titulo={t('prestador.servicio.titulo')}
          />
          <Boton
            etiqueta={t('prestador.servicio.titulo')}
            onPress={() => router.replace(RUTAS_PRESTADOR.servicios)}
            variante={VARIANTE.secundario}
          />
        </>
      ) : null}

      {!cargando && servicio !== null ? (
        <View style={estilos.contenedor}>
          <FormularioServicio
            error={errorGuardar}
            errores={errores}
            etiquetaGuardando={t('prestador.servicio.guardando')}
            etiquetaGuardar={t('prestador.servicio.guardar')}
            guardando={guardando}
            inicial={servicioDesde(servicio)}
            lugares={lugares}
            onGuardar={(datos) => void guardarServicio(datos)}
          />
          <Boton
            cargando={eliminando}
            etiqueta={
              confirmandoBorrado
                ? t('prestador.servicio.confirmarEliminar')
                : t('prestador.servicio.eliminar')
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
