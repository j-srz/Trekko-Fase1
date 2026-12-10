import Constants from 'expo-constants';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, {
  Polyline,
  PROVIDER_DEFAULT,
  PROVIDER_GOOGLE,
  type Region,
} from 'react-native-maps';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { mapaNativoDisponible } from '@/features/mapa/components/MapaPois';

import type { SegmentoTrazado } from '../services/polyline';

type Props = {
  segmentos: readonly SegmentoTrazado[];
  testID: string;
  alto?: number;
};

/** Mismos valores que `MapaPois` (provider por plataforma y clave). */
const GOOGLE_CONFIGURADO =
  Constants.expoConfig?.extra?.googleMapsHabilitado === true;
const PROVEEDOR =
  Platform.OS === 'ios' && !GOOGLE_CONFIGURADO
    ? PROVIDER_DEFAULT
    : PROVIDER_GOOGLE;

function idVacio(testID: string): string {
  return `${testID}-vacio`;
}

function idSegmento(testID: string, indice: number): string {
  return `${testID}-segmento-${indice}`;
}

function regionDe(segmentos: readonly SegmentoTrazado[]): Region | null {
  const puntos = segmentos.flatMap((segmento) => segmento.puntos);
  if (puntos.length === 0) {
    return null;
  }

  const latitudes = puntos.map((punto) => punto.latitude);
  const longitudes = puntos.map((punto) => punto.longitude);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.4, 0.01),
    longitudeDelta: Math.max((maxLng - minLng) * 1.4, 0.01),
  };
}

/**
 * Trazo de un itinerario o ruta sobre el mapa (Ola 3). Cada tramo usa la
 * polyline real si existe; si no, la línea recta ya calculada por
 * `construirSegmentos`. Sin mapa nativo muestra un aviso, no falla.
 */
export function TrazadoMapa({ segmentos, testID, alto = 210 }: Props) {
  const region = regionDe(segmentos);
  const disponible = mapaNativoDisponible(Platform.OS, GOOGLE_CONFIGURADO);

  if (region === null || !disponible) {
    return (
      <View style={[estilos.vacio, { height: alto }]} testID={idVacio(testID)}>
        <Text allowFontScaling style={estilos.vacioTexto}>
          {region === null
            ? t('itinerarios.trazado.sinDatos')
            : t('itinerarios.trazado.mapaNoDisponible')}
        </Text>
      </View>
    );
  }

  return (
    <MapView
      accessibilityLabel={t('itinerarios.resultado.mapa')}
      initialRegion={region}
      provider={PROVEEDOR}
      rotateEnabled={false}
      scrollEnabled={false}
      showsCompass={false}
      showsMyLocationButton={false}
      style={[estilos.mapa, { height: alto }]}
      testID={testID}
      zoomEnabled={false}
    >
      {segmentos.map((segmento, indice) => (
        <Polyline
          coordinates={segmento.puntos}
          key={idSegmento(testID, indice)}
          lineDashPattern={segmento.estimado ? [10, 6] : undefined}
          strokeColor={
            segmento.estimado ? colores.terracotaTexto : colores.verdeAventura
          }
          strokeWidth={4}
          testID={idSegmento(testID, indice)}
        />
      ))}
    </MapView>
  );
}

const estilos = StyleSheet.create({
  mapa: {
    width: '100%',
    borderRadius: radio.tarjeta,
  },
  vacio: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    backgroundColor: colores.superficieSuave,
  },
  vacioTexto: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
});
