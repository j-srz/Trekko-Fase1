import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Tarjeta } from '@/shared/ui';

import {
  etiquetaAccesibleTarjeta,
  formatearCosto,
  textoResenas,
} from '../formato';
import { estadoDeHorario } from '../services/horario';
import { ICONOS, ROLES, TESTID, type PoiVista } from '../types';
import { EstadoAbierto } from './EstadoAbierto';

type Props = {
  poi: PoiVista;
  /** Solo para pruebas: instante con el que se calcula "Abierto ahora". */
  ahora?: Date;
  onPress: (id: string) => void;
  testID?: string;
};

/**
 * Tarjeta del directorio. Es UN solo elemento accesible con etiqueta completa
 * ("nombre, categoría, estado, costo") y pista "Ver la ficha del lugar" (tarea 6).
 */
function PoiTarjetaBase({ poi, ahora, onPress, testID }: Props) {
  const estado = estadoDeHorario(poi.horario, ahora ?? new Date());
  const etiqueta = etiquetaAccesibleTarjeta(poi, estado);

  return (
    <Pressable
      accessibilityHint={t('inicio.verFicha')}
      accessibilityLabel={etiqueta}
      accessibilityRole={ROLES.boton}
      onPress={() => onPress(poi.id)}
      testID={testID ?? TESTID.tarjeta}
    >
      <Tarjeta>
        <View style={estilos.filaTitulo}>
          <Text allowFontScaling style={estilos.nombre}>
            {poi.nombre}
          </Text>
          {poi.destacado ? (
            <View style={estilos.destacado}>
              <Ionicons name={ICONOS.destacado} size={14} color={colores.terracotaTexto} />
              <Text allowFontScaling style={estilos.destacadoTexto}>
                {t('catalogo.destacado')}
              </Text>
            </View>
          ) : null}
        </View>

        <Text allowFontScaling style={estilos.categoria}>
          {poi.categoria.nombre}
        </Text>

        <EstadoAbierto accesible={false} estado={estado} />

        <View style={estilos.filaDatos}>
          <Text allowFontScaling style={estilos.dato}>
            {formatearCosto(poi.costoPromedio)}
          </Text>
          <Text allowFontScaling style={estilos.dato}>
            {textoResenas(poi.puntuacionVisible, poi.numResenas)}
          </Text>
        </View>
      </Tarjeta>
    </Pressable>
  );
}

/** Las tarjetas no se vuelven a pintar si sus datos no cambian (300 POIs). */
export const PoiTarjeta = memo(PoiTarjetaBase);

const estilos = StyleSheet.create({
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.sm,
  },
  nombre: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  destacado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.xs,
    borderRadius: radio.chip,
    backgroundColor: colores.avisoFondo,
  },
  destacadoTexto: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.terracotaTexto,
  },
  categoria: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  filaDatos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  dato: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
});
