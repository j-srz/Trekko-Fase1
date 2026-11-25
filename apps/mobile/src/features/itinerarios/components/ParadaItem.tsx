import { StyleSheet, Text, View } from 'react-native';

import type { Parada } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Boton, Tarjeta } from '@/shared/ui';

import {
  textoCostoParada,
  textoDuracionParada,
  textoLlegada,
  textoTrasladoParada,
} from '../formato';
import { ROLES, testIdParada, VARIANTE } from '../types';

type Props = {
  parada: Parada;
  dia: number;
  onAbrirPoi?: (poiId: string) => void;
};

/** Una parada del resultado: hora, duración, costo y traslado. */
export function ParadaItem({ parada, dia, onAbrirPoi }: Props) {
  const orden = `${parada.orden}.`;

  return (
    <Tarjeta testID={testIdParada(dia, parada.poiId)}>
      <View style={estilos.cabecera}>
        <Text allowFontScaling style={estilos.orden}>
          {orden}
        </Text>
        <Text
          accessibilityRole={ROLES.encabezado}
          allowFontScaling
          style={estilos.nombre}
        >
          {parada.nombre}
        </Text>
      </View>

      <View style={estilos.fila}>
        <Text allowFontScaling style={estilos.etiqueta}>
          {textoLlegada(parada.horaLlegada)}
        </Text>
        <Text allowFontScaling style={estilos.valor}>
          {textoDuracionParada(parada.duracionVisitaMin)}
        </Text>
      </View>

      <View style={estilos.fila}>
        <Text allowFontScaling style={estilos.valor}>
          {textoCostoParada(parada.costoMxn)}
        </Text>
        <Text allowFontScaling style={estilos.etiqueta}>
          {textoTrasladoParada(parada.traslado)}
        </Text>
      </View>

      {onAbrirPoi !== undefined ? (
        <Boton
          etiqueta={t('itinerarios.parada.verLugar')}
          onPress={() => onAbrirPoi(parada.poiId)}
          variante={VARIANTE.texto}
        />
      ) : null}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.xs,
  },
  orden: {
    ...tipografia.subtitulo,
    color: colores.terracotaTexto,
    fontWeight: '700',
  },
  nombre: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: espacio.xs,
  },
  etiqueta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  valor: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
});
