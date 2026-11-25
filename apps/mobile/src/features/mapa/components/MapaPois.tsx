import Constants from 'expo-constants';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, {
  Marker,
  PROVIDER_DEFAULT,
  PROVIDER_GOOGLE,
  type Region,
} from 'react-native-maps';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';

import { etiquetaGrupo } from '../formato';
import { agruparPois } from '../services/agrupacion.service';
import {
  CENTRO_RESPALDO,
  DELTA_MAPA,
  PUNTEROS,
  TESTID,
  testIdGrupo,
  type OrigenMapa,
  type PoiMapa,
} from '../types';
import { PinCategoria } from './PinCategoria';

type Props = {
  pois: PoiMapa[];
  /** Centro actual; al cambiar se anima la cámara. */
  centro: OrigenMapa | null;
  mostrarUbicacion: boolean;
  onPressPoi: (poi: PoiMapa) => void;
};

/**
 * Provider: Google en Android siempre (es el único SDK del mapa). En iOS usa
 * Apple Maps si el build no trajo `GOOGLE_MAPS_API_KEY` (decisión F0505-04).
 */
const GOOGLE_CONFIGURADO = Constants.expoConfig?.extra?.googleMapsHabilitado === true;
const PROVEEDOR =
  Platform.OS === 'ios' && !GOOGLE_CONFIGURADO ? PROVIDER_DEFAULT : PROVIDER_GOOGLE;

function regionDe(centro: OrigenMapa | null): Region {
  const delta = centro?.tipo === 'usuario' ? DELTA_MAPA.usuario : DELTA_MAPA.latitud;
  return {
    latitude: centro?.lat ?? CENTRO_RESPALDO.lat,
    longitude: centro?.lng ?? CENTRO_RESPALDO.lng,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

/** Mapa con pines por categoría y agrupación por rejilla (tareas 1 y 2). */
export function MapaPois({ pois, centro, mostrarUbicacion, onPressPoi }: Props) {
  const mapa = useRef<MapView | null>(null);
  const [region, setRegion] = useState<Region>(() => regionDe(centro));

  // Recentrar cuando cambia el origen (mi ubicación o municipio elegido).
  useEffect(() => {
    if (centro === null) {
      return;
    }
    mapa.current?.animateToRegion(regionDe(centro), 350);
  }, [centro]);

  const grupos = useMemo(() => agruparPois(pois, region), [pois, region]);

  const abrirGrupo = useCallback(
    (lat: number, lng: number) => {
      const destino: Region = {
        latitude: lat,
        longitude: lng,
        latitudeDelta: Math.max(region.latitudeDelta / 2.5, 0.005),
        longitudeDelta: Math.max(region.longitudeDelta / 2.5, 0.005),
      };
      mapa.current?.animateToRegion(destino, 300);
      setRegion(destino);
    },
    [region.latitudeDelta, region.longitudeDelta],
  );

  return (
    <MapView
      accessibilityLabel={t('pestanas.mapa')}
      initialRegion={regionDe(centro)}
      onRegionChangeComplete={setRegion}
      provider={PROVEEDOR}
      ref={mapa}
      rotateEnabled={false}
      showsCompass={false}
      showsMyLocationButton={false}
      showsUserLocation={mostrarUbicacion}
      style={estilos.mapa}
      testID={TESTID.mapa}
    >
      {grupos.map((grupo) =>
        grupo.pois.length > 1 ? (
          <Marker
            accessibilityHint={t('mapa.grupoAccesible')}
            accessibilityLabel={etiquetaGrupo(grupo.pois.length)}
            anchor={{ x: 0.5, y: 0.5 }}
            coordinate={{ latitude: grupo.lat, longitude: grupo.lng }}
            key={grupo.id}
            onPress={() => abrirGrupo(grupo.lat, grupo.lng)}
            testID={testIdGrupo(grupo.id)}
          >
            <View pointerEvents={PUNTEROS.ninguno} style={estilos.grupo}>
              <Text allowFontScaling style={estilos.grupoNumero}>
                {grupo.pois.length}
              </Text>
              <Text allowFontScaling style={estilos.grupoTexto}>
                {t('mapa.lugares')}
              </Text>
            </View>
          </Marker>
        ) : grupo.pois[0] !== undefined ? (
          <PinCategoria
            key={grupo.id}
            onPress={onPressPoi}
            poi={grupo.pois[0]}
          />
        ) : null,
      )}
    </MapView>
  );
}

const estilos = StyleSheet.create({
  mapa: {
    flex: 1,
    width: '100%',
  },
  grupo: {
    minWidth: 52,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espacio.xs,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colores.superficie,
    backgroundColor: colores.azulProfundo,
  },
  grupoNumero: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoInverso,
  },
  grupoTexto: {
    ...tipografia.pie,
    fontSize: 9,
    lineHeight: 11,
    color: colores.textoInverso,
  },
});
