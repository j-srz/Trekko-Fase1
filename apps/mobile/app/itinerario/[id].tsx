import { Alert, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { ResultadoItinerario } from '@/features/itinerarios/components/ResultadoItinerario';
import { etiquetaSync, textoMotivo, tituloItinerario } from '@/features/itinerarios/formato';
import { useItinerarioDetalle } from '@/features/itinerarios/hooks/useItinerarios';
import { useTrazadoItinerario } from '@/features/itinerarios/hooks/useTrazadoItinerario';
import {
  TESTID,
  TIPO_BANNER,
  VARIANTE,
} from '@/features/itinerarios/types';
import { Banner, Boton, Cabecera, Cargando, EstadoVacio, Insignia, Pantalla } from '@/shared/ui';

/** Detalle de un itinerario guardado, disponible sin conexión (FRONT-06, UI-01). */
export default function PantallaItinerarioDetalle() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { conectado } = useConectividad();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const itinerarioId = id ?? '';
  const { itinerario, cargando, error, eliminando, eliminar, recargar } =
    useItinerarioDetalle({ id: itinerarioId, conectado });
  const coordenadas = useTrazadoItinerario(itinerario);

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

  const paradas =
    itinerario === null
      ? 0
      : itinerario.propuesta.dias.reduce((suma, dia) => suma + dia.paradas.length, 0);
  const etiquetaParadas = `${paradas} ${t('itinerarios.lista.paradas')}`;

  return (
    <Pantalla conScroll>
      <Cabecera
        eyebrow={t('itinerarios.eyebrowGuardado')}
        onVolver={() => router.back()}
        titulo={itinerario === null ? t('itinerarios.detalle.titulo') : tituloItinerario(itinerario)}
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
            <Insignia etiqueta={etiquetaParadas} />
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
            coordenadas={coordenadas}
            propuesta={itinerario.propuesta}
            soloLectura
          />

          <Boton
            etiqueta={t('itinerarios.editarParadas')}
            onPress={() => router.push(`/itinerario/editar/${itinerarioId}`)}
            testID={TESTID.editarParadas}
            variante={VARIANTE.secundario}
          />

          <Boton
            cargando={eliminando}
            etiqueta={t('itinerarios.detalle.eliminar')}
            onPress={confirmarEliminar}
            testID={TESTID.eliminar}
            variante={VARIANTE.texto}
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
    alignItems: 'flex-start',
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
