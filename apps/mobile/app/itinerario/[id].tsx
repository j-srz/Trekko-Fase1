import { Alert, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { ResultadoItinerario } from '@/features/itinerarios/components/ResultadoItinerario';
import { etiquetaSync, textoMotivo } from '@/features/itinerarios/formato';
import { useItinerarioDetalle } from '@/features/itinerarios/hooks/useItinerarios';
import {
  TESTID,
  TIPO_BANNER,
  VARIANTE,
} from '@/features/itinerarios/types';
import { Banner, Boton, Cargando, EstadoVacio, Pantalla } from '@/shared/ui';

/** Detalle de un itinerario guardado, disponible sin conexión (FRONT-06). */
export default function PantallaItinerarioDetalle() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { conectado } = useConectividad();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const itinerarioId = id ?? '';
  const { itinerario, cargando, error, eliminando, eliminar, recargar } =
    useItinerarioDetalle({ id: itinerarioId, conectado });

  const confirmarEliminar = () => {
    if (itinerario === null) {
      return;
    }
    Alert.alert(
      t('itinerarios.lista.eliminar'),
      t('itinerarios.lista.eliminarConfirmacion'),
      [
        { text: t('itinerarios.volver'), style: 'cancel' },
        {
          text: t('itinerarios.lista.eliminar'),
          style: 'destructive',
          onPress: () => {
            void (async () => {
              const eliminado = await eliminar();
              if (eliminado) {
                router.back();
              }
            })();
          },
        },
      ],
    );
  };

  return (
    <Pantalla conScroll titulo={t('itinerarios.detalle.titulo')}>
      <Boton
        etiqueta={t('itinerarios.detalle.volverLista')}
        onPress={() => router.back()}
        variante={VARIANTE.texto}
      />

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={recargar}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      {cargando && itinerario === null ? (
        <Cargando mensaje={t('itinerarios.detalle.cargando')} />
      ) : itinerario === null ? (
        <EstadoVacio
          mensaje={t('itinerarios.detalle.noEncontradoDetalle')}
          titulo={t('itinerarios.detalle.noEncontrado')}
        />
      ) : (
        <View style={estilos.contenido}>
          <View style={estilos.estado}>
            <Text
              allowFontScaling
              style={[
                estilos.estadoTexto,
                {
                  color:
                    itinerario.estadoSync === 'ok'
                      ? colores.verdeAventuraTexto
                      : colores.avisoTexto,
                },
              ]}
            >
              {etiquetaSync(itinerario.estadoSync)}
            </Text>
            {itinerario.motivoRechazo !== null ? (
              <Text allowFontScaling style={estilos.motivo}>
                {textoMotivo(itinerario.motivoRechazo)}
              </Text>
            ) : null}
          </View>

          <ResultadoItinerario
            propuesta={itinerario.propuesta}
            soloLectura
          />

          <Boton
            cargando={eliminando}
            etiqueta={t('itinerarios.detalle.eliminar')}
            onPress={confirmarEliminar}
            testID={TESTID.eliminar}
            variante={VARIANTE.secundario}
          />
        </View>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.md,
  },
  estado: {
    gap: espacio.xs,
  },
  estadoTexto: {
    ...tipografia.secundario,
    fontWeight: '700',
  },
  motivo: {
    ...tipografia.pie,
    color: colores.errorTexto,
  },
});
