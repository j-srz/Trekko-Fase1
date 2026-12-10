import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';

import { Icono } from './icono';

/** Alturas a partir de las cuales el ícono se dibuja grande. */
const ALTO_ICONO_GRANDE = 120;
const TAMANO_ICONO_GRANDE = 36;
const TAMANO_ICONO_CHICO = 20;

type TonoSinFoto = 'verde' | 'neutro';

type Props = {
  /** Icono decorativo de la categoría; se oculta al lector de pantalla. */
  icono: ComponentProps<typeof Icono>['name'];
  /** Nombre visible de la categoría (texto real, no decorativo). */
  etiqueta: string;
  /** Alto del contenedor; el ancho es el del contenedor padre. */
  alto?: number;
  /** Radio de las esquinas; por defecto el de los héroes (DESIGN.md §5). */
  redondeado?: number;
  /** Tono del fondo suave (DESIGN.md §6.7). */
  tono?: TonoSinFoto;
  testID?: string;
};

/**
 * Placeholder elegante cuando no hay fotografía (DESIGN.md §6.7, regla del
 * rediseño): contenedor de fondo suave, icono de la categoría y su etiqueta.
 * Nunca se dejan huecos vacíos ni imágenes rotas.
 */
export function SinFoto({
  icono,
  etiqueta,
  alto = 180,
  redondeado = radio.imagen,
  tono = 'verde',
  testID,
}: Props) {
  const grande = alto >= ALTO_ICONO_GRANDE;

  return (
    <View
      style={[
        estilos.contenedor,
        tono === 'neutro' ? estilos.tonoNeutro : null,
        { borderRadius: redondeado, height: alto },
      ]}
      testID={testID}
    >
      <Icono
        color={colores.azulProfundo}
        name={icono}
        size={grande ? TAMANO_ICONO_GRANDE : TAMANO_ICONO_CHICO}
      />
      <Text allowFontScaling style={estilos.texto}>
        {etiqueta}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.xs,
    backgroundColor: colores.verdeSuave,
    overflow: 'hidden',
  },
  tonoNeutro: {
    backgroundColor: colores.superficieSuave,
  },
  texto: {
    ...tipografia.etiqueta,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
});
