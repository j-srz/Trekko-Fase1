import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';

type Props = {
  /** Texto que describe qué se está cargando. */
  mensaje?: string;
  testID?: string;
};

export function Cargando({ mensaje, testID }: Props) {
  const texto = mensaje ?? cadenas.comun.cargando;

  return (
    <View
      accessible
      accessibilityLabel={texto}
      accessibilityLiveRegion="polite"
      accessibilityRole="progressbar"
      style={estilos.contenedor}
      testID={testID}
    >
      <ActivityIndicator color={colores.verdeAventuraTexto} />
      <Text allowFontScaling style={estilos.texto}>
        {texto}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.sm,
    paddingVertical: espacio.lg,
  },
  texto: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
});
