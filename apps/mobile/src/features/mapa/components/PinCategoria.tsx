import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Marker } from 'react-native-maps';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';
import { estadoDeHorario } from '@/features/catalogo/services/horario';

import { etiquetaAccesiblePin, etiquetaCategoriaMapa } from '../formato';
import {
  ICONO_DESTACADO,
  PRESENTACION_CATEGORIA,
  PRESENTACION_RESPALDO,
  PUNTEROS,
  testIdPin,
  type FormaPin,
  type PoiMapa,
} from '../types';

type Props = {
  poi: PoiMapa;
  /** Solo para pruebas: instante con el que se calcula el estado. */
  ahora?: Date;
  onPress: (poi: PoiMapa) => void;
};

const FORMAS: Record<FormaPin, ViewStyle> = {
  circulo: { borderRadius: 999 },
  redondeada: { borderRadius: 14 },
  cuadrada: { borderRadius: 4 },
  pastilla: { borderRadius: 999, minWidth: 64, paddingHorizontal: espacio.sm },
};

/**
 * Pin de una categoría: icono + forma + etiqueta visible, nunca solo color
 * (tarea 2). El `Marker` es el elemento accesible y abre la hoja del POI.
 */
export function PinCategoria({ poi, ahora, onPress }: Props) {
  const presentacion =
    PRESENTACION_CATEGORIA[poi.categoria.slug] ?? PRESENTACION_RESPALDO;
  const estado = estadoDeHorario(poi.horario, ahora ?? new Date());
  const etiqueta = etiquetaAccesiblePin(poi, estado);
  const etiquetaCategoria = etiquetaCategoriaMapa(
    poi.categoria.slug,
    poi.categoria.nombre,
  );

  return (
    <Marker
      accessibilityHint={t('mapa.hoja.verFicha')}
      accessibilityLabel={etiqueta}
      anchor={{ x: 0.5, y: 1 }}
      coordinate={{ latitude: poi.ubicacion.lat, longitude: poi.ubicacion.lng }}
      onPress={() => onPress(poi)}
      testID={testIdPin(poi.id)}
      zIndex={poi.destacado ? 2 : 1}
    >
      <View pointerEvents={PUNTEROS.ninguno} style={estilos.contenedor}>
        {poi.destacado ? (
          <View style={estilos.destacado}>
            <Icono color={colores.terracotaTexto} name={ICONO_DESTACADO} size={12} />
            <Text allowFontScaling style={estilos.destacadoTexto}>
              {t('catalogo.destacado')}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            estilos.burbuja,
            FORMAS[presentacion.forma],
            { backgroundColor: presentacion.fondo },
          ]}
        >
          <Icono color={colores.textoInverso} name={presentacion.icono} size={20} />
        </View>

        <View style={estilos.etiqueta}>
          <Text allowFontScaling numberOfLines={2} style={estilos.etiquetaTexto}>
            {etiquetaCategoria}
          </Text>
        </View>
      </View>
    </Marker>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    gap: 2,
  },
  burbuja: {
    // Área táctil mínima (44 pt / 48 dp); el pin se pulsa sobre el mapa.
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colores.superficie,
  },
  destacado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: espacio.xs,
    paddingVertical: 1,
    borderRadius: radio.chip,
    backgroundColor: colores.avisoFondo,
  },
  destacadoTexto: {
    ...tipografia.pie,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
    color: colores.terracotaTexto,
  },
  etiqueta: {
    maxWidth: 104,
    paddingHorizontal: espacio.xs,
    paddingVertical: 1,
    borderRadius: radio.chip,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  etiquetaTexto: {
    ...tipografia.pie,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
});
