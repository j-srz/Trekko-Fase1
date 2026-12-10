import { StyleSheet, Text, View } from 'react-native';

import type { Parada } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Boton, Insignia, Tarjeta } from '@/shared/ui';

import {
  textoCostoParada,
  textoDuracionParada,
  textoLlegada,
  textoTrasladoParada,
} from '../formato';
import {
  ROLES,
  testIdEstimado,
  testIdParada,
  VARIANTE,
} from '../types';

type Props = {
  parada: Parada;
  dia: number;
  onAbrirPoi?: (poiId: string) => void;
};

const TONO_AVISO = 'aviso' as const;

/**
 * Una parada del resultado: hora, duración, costo y traslado. El punto verde
 * conecta con la línea guía que dibuja el contenedor del día (DESIGN.md §6.11).
 */
export function ParadaItem({ parada, dia, onAbrirPoi }: Props) {
  const orden = `${parada.orden}.`;

  return (
    <View style={estilos.fila}>
      <View style={estilos.puntoColumna}>
        <View style={estilos.punto} />
      </View>
      <View style={estilos.envoltura}>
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

          <View style={estilos.filaDatos}>
            <Text allowFontScaling style={estilos.etiqueta}>
              {textoLlegada(parada.horaLlegada)}
            </Text>
            <Text allowFontScaling style={estilos.valor}>
              {textoDuracionParada(parada.duracionVisitaMin)}
            </Text>
          </View>

          <View style={estilos.filaDatos}>
            <Text allowFontScaling style={estilos.valor}>
              {textoCostoParada(parada.costoMxn)}
            </Text>
            <Text allowFontScaling style={estilos.etiqueta}>
              {textoTrasladoParada(parada.traslado)}
            </Text>
          </View>

          {parada.traslado?.estimado === true ? (
            <Insignia
              etiqueta={t('itinerarios.parada.estimado')}
              testID={testIdEstimado(dia, parada.poiId)}
              tono={TONO_AVISO}
            />
          ) : null}

          {onAbrirPoi !== undefined ? (
            <Boton
              etiqueta={t('itinerarios.parada.verLugar')}
              onPress={() => onAbrirPoi(parada.poiId)}
              variante={VARIANTE.texto}
            />
          ) : null}
        </Tarjeta>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  /** Punto del timeline a la izquierda; la guía la dibuja el contenedor. */
  fila: {
    flexDirection: 'row',
  },
  puntoColumna: {
    width: 16,
    alignItems: 'center',
  },
  punto: {
    width: 12,
    height: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colores.verdeAventura,
    backgroundColor: colores.superficie,
    marginTop: espacio.md + 2,
  },
  envoltura: {
    flex: 1,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.xs,
  },
  /** *Eyebrow* de orden en versalitas verdes (DESIGN.md §6.11). */
  orden: {
    ...tipografia.etiqueta,
    color: colores.verdeAventuraTexto,
    paddingTop: espacio.xs,
  },
  nombre: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  filaDatos: {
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
