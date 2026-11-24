import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colores, espacio, tipografia } from '@/core/theme/tokens';

type Props = PropsWithChildren<{
  /** Título visible y anunciado como encabezado. */
  titulo?: string;
  /** Usa ScrollView cuando el contenido puede exceder la pantalla. */
  conScroll?: boolean;
  testID?: string;
}>;

/**
 * Contenedor base de toda pantalla: fondo del tema, área segura y márgenes
 * laterales de 24. Los layouts usan `flex`, nunca anchos fijos (tablets).
 */
export function Pantalla({ children, titulo, conScroll = false, testID }: Props) {
  const contenido = (
    <>
      {titulo !== undefined ? (
        <Text accessibilityRole="header" allowFontScaling style={estilos.titulo}>
          {titulo}
        </Text>
      ) : null}
      {children}
    </>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={estilos.contenedor} testID={testID}>
      {conScroll ? (
        <ScrollView contentContainerStyle={estilos.contenido}>{contenido}</ScrollView>
      ) : (
        <View style={estilos.contenido}>{contenido}</View>
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colores.blancoHueso,
  },
  contenido: {
    flexGrow: 1,
    gap: espacio.md,
    paddingHorizontal: espacio.margenLateral,
    paddingVertical: espacio.lg,
  },
  titulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
});
