import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { colores, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import { ACCESIBILIDAD, ICONOS, REGION_VIVA } from '../types';

type Props = {
  etiqueta: string;
  aceptado: boolean;
  onCambiar: (aceptado: boolean) => void;
  error?: string;
  testID?: string;
};

/**
 * Casilla de "Acepto el aviso de privacidad" (FRONT-03 tarea 1).
 *
 * No existe en el catálogo base de FRONT-01, así que vive en el feature:
 * expone rol `checkbox`, estado `checked`, texto visible (nunca solo color) y
 * área táctil mínima. El error se anuncia por `accessibilityLiveRegion`.
 */
export function CasillaAviso({ etiqueta, aceptado, onCambiar, error, testID }: Props) {
  useAnuncioAccesible(error);

  return (
    <View style={estilos.contenedor}>
      <Pressable
        accessibilityRole={ACCESIBILIDAD.casilla}
        accessibilityLabel={etiqueta}
        accessibilityState={{ checked: aceptado }}
        onPress={() => onCambiar(!aceptado)}
        style={({ pressed }) => [estilos.fila, pressed ? estilos.presionada : null]}
        testID={testID}
      >
        <View style={[estilos.caja, aceptado ? estilos.cajaMarcada : null]}>
          {aceptado ? (
            <Icono color={colores.textoInverso} name={ICONOS.marca} size={18} />
          ) : null}
        </View>
        <Text allowFontScaling style={estilos.etiqueta}>
          {etiqueta}
        </Text>
      </Pressable>
      {error !== undefined ? (
        <Text accessibilityLiveRegion={REGION_VIVA.educada} allowFontScaling style={estilos.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    minHeight: tactil.minimo,
    paddingVertical: espacio.xs,
  },
  presionada: {
    opacity: 0.7,
  },
  caja: {
    width: 24,
    height: 24,
    borderRadius: radio.boton - 8,
    borderWidth: 1.5,
    borderColor: colores.azulProfundo,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficie,
  },
  cajaMarcada: {
    backgroundColor: colores.verdeAventuraTexto,
    borderColor: colores.verdeAventuraTexto,
  },
  etiqueta: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
