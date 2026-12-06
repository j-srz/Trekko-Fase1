import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';

type Props = {
  /** Etiquetas de cada paso, en orden. */
  pasos: string[];
  /** Índice (desde 0) del paso activo: los anteriores y el activo quedan completos. */
  actual: number;
  testID?: string;
};

/**
 * Indicador de asistente (UI-01, pantallas «Crear itinerario»): micro-etiqueta
 * «PASO n DE N», barra segmentada y nombre de cada paso. Se anuncia como un
 * único elemento con el paso activo.
 */
export function ProgresoPasos({ pasos, actual, testID }: Props) {
  const total = pasos.length;
  const nombreActual = pasos[actual] ?? '';
  const etiqueta = `${t('comun.paso')} ${actual + 1} ${t('comun.de')} ${total}: ${nombreActual}`;

  return (
    <View accessibilityLabel={etiqueta} accessible style={estilos.contenedor} testID={testID}>
      <Text allowFontScaling style={estilos.eyebrow}>
        {`${t('comun.paso')} ${actual + 1} ${t('comun.de')} ${total}`}
      </Text>
      <View style={estilos.barras}>
        {pasos.map((nombre, indice) => (
          <View
            key={nombre}
            style={[
              estilos.barra,
              indice <= actual ? estilos.barraCompleta : estilos.barraPendiente,
            ]}
          />
        ))}
      </View>
      <View style={estilos.nombres}>
        {pasos.map((nombre, indice) => (
          <Text
            allowFontScaling
            key={nombre}
            style={[estilos.nombre, indice === actual ? estilos.nombreActivo : null]}
          >
            {nombre}
          </Text>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  eyebrow: {
    ...tipografia.etiqueta,
    color: colores.verdeAventuraTexto,
  },
  barras: {
    flexDirection: 'row',
    gap: espacio.xs,
  },
  barra: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },
  barraCompleta: {
    backgroundColor: colores.verdeAventura,
  },
  barraPendiente: {
    backgroundColor: colores.borde,
  },
  nombres: {
    flexDirection: 'row',
    gap: espacio.xs,
  },
  nombre: {
    ...tipografia.pie,
    flex: 1,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
  nombreActivo: {
    fontWeight: '700',
    color: colores.textoPrimario,
  },
});
