import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colores, espacio, tipografia } from '@/core/theme/tokens';

type Props = PropsWithChildren<{
  /** Título visible y anunciado como encabezado. */
  titulo?: string;
  /** Usa ScrollView cuando el contenido puede exceder la pantalla. */
  conScroll?: boolean;
  /**
   * Barra de acción fija bajo el contenido (DESIGN.md §6.9): se renderiza
   * FUERA del scroll para que el CTA quede siempre visible.
   */
  pie?: ReactNode;
  testID?: string;
}>;

/**
 * Contenedor base de toda pantalla: lienzo cálido del tema, área segura y
 * márgenes laterales de 24. Los layouts usan `flex`, nunca anchos fijos
 * (tablets).
 */
export function Pantalla({ children, titulo, conScroll = false, pie, testID }: Props) {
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
        <ScrollView contentContainerStyle={estilos.contenido} style={estilos.scroll}>
          {contenido}
        </ScrollView>
      ) : (
        <View style={estilos.contenido}>{contenido}</View>
      )}
      {pie !== undefined ? (
        <SafeAreaView edges={['bottom', 'left', 'right']} style={estilos.pie}>
          {pie}
        </SafeAreaView>
      ) : null}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  scroll: {
    flex: 1,
  },
  contenido: {
    flexGrow: 1,
    gap: espacio.md,
    paddingHorizontal: espacio.margenLateral,
    paddingVertical: espacio.lg,
  },
  /** Barra de acción inferior: blanca, hairline superior y área segura inferior. */
  pie: {
    backgroundColor: colores.superficie,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    paddingHorizontal: espacio.margenLateral,
    paddingVertical: espacio.md,
  },
  titulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
});
