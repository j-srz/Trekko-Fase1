import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colores, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';

/**
 * Variantes del botón. `danger` es la acción destructiva (rojo): se usa en
 * «Quitar» de la edición de paradas (UI-01, Edición 01–02).
 */
export type VarianteBoton = 'primario' | 'secundario' | 'texto' | 'danger';

type Props = {
  etiqueta: string;
  onPress: () => void;
  variante?: VarianteBoton;
  /** Muestra el indicador, anuncia `busy` y deshabilita el toque. */
  cargando?: boolean;
  deshabilitado?: boolean;
  testID?: string;
};

const COLOR_TEXTO: Record<VarianteBoton, string> = {
  primario: colores.textoInverso,
  secundario: colores.azulProfundo,
  texto: colores.verdeAventuraTexto,
  danger: colores.textoInverso,
};

export function Boton({
  etiqueta,
  onPress,
  variante = 'primario',
  cargando = false,
  deshabilitado = false,
  testID,
}: Props) {
  const bloqueado = deshabilitado || cargando;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: bloqueado, busy: cargando }}
      disabled={bloqueado}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        estilos.base,
        estilos[variante],
        pressed && !bloqueado ? estilos.presionado : null,
        bloqueado ? estilos.bloqueado : null,
      ]}
    >
      {cargando ? (
        // El lector de pantalla ya anuncia `busy` en el botón.
        <ActivityIndicator
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          color={COLOR_TEXTO[variante]}
        />
      ) : null}
      <Text allowFontScaling style={[estilos.etiqueta, { color: COLOR_TEXTO[variante] }]}>
        {etiqueta}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: tactil.minimo,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.sm,
    paddingHorizontal: espacio.lg,
    paddingVertical: espacio.sm,
    borderRadius: radio.boton,
  },
  primario: {
    backgroundColor: colores.verdeAventuraTexto,
  },
  secundario: {
    backgroundColor: colores.superficie,
    borderWidth: 1.5,
    borderColor: colores.azulProfundo,
  },
  texto: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: colores.errorTexto,
  },
  presionado: {
    opacity: 0.85,
  },
  bloqueado: {
    opacity: 0.5,
  },
  etiqueta: {
    ...tipografia.cuerpo,
    fontWeight: '600',
  },
});
