import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';

type Props = {
  /** Si no se indica, se usa la cadena común de vacío. */
  titulo?: string;
  mensaje?: string;
  testID?: string;
};

export function EstadoVacio({ titulo, mensaje, testID }: Props) {
  const tituloFinal = titulo ?? cadenas.comun.vacio;
  const mensajeFinal = mensaje ?? cadenas.comun.vacioDetalle;

  return (
    <View
      accessible
      accessibilityHint={mensajeFinal}
      accessibilityLabel={tituloFinal}
      accessibilityRole="summary"
      style={estilos.contenedor}
      testID={testID}
    >
      <Ionicons name="compass-outline" size={40} color={colores.textoSecundario} />
      <Text allowFontScaling style={estilos.titulo}>
        {tituloFinal}
      </Text>
      <Text allowFontScaling style={estilos.mensaje}>
        {mensajeFinal}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.sm,
    paddingVertical: espacio.xl,
  },
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    textAlign: 'center',
  },
  mensaje: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
});
