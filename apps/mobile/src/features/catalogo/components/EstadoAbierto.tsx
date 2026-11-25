import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import { etiquetaEstado } from '../formato';
import type { EstadoHorario } from '../services/horario';
import { ICONOS } from '../types';

type Props = {
  estado: EstadoHorario;
  /** `false` dentro de una tarjeta, que ya es el elemento accesible. */
  accesible?: boolean;
  testID?: string;
};

/** Estado de apertura: SIEMPRE texto + icono, nunca solo color. */
export function EstadoAbierto({ estado, accesible = true, testID }: Props) {
  const presentacion = PRESENTACION[estado];
  const texto = etiquetaEstado(estado);

  return (
    <View
      accessible={accesible}
      accessibilityLabel={texto}
      style={[estilos.fila, { backgroundColor: presentacion.fondo }]}
      testID={testID}
    >
      <Icono color={presentacion.color} name={presentacion.icono} size={16} />
      <Text allowFontScaling style={[estilos.texto, { color: presentacion.color }]}>
        {texto}
      </Text>
    </View>
  );
}

/** Insignia suave por estado (DESIGN.md §6.4); las parejas cumplen AA. */
const PRESENTACION: Record<
  EstadoHorario,
  { icono: (typeof ICONOS)[keyof typeof ICONOS]; color: string; fondo: string }
> = {
  abierto: {
    icono: ICONOS.abierto,
    color: colores.verdeAventuraTexto,
    fondo: colores.verdeSuave,
  },
  cerrado: { icono: ICONOS.cerrado, color: colores.errorTexto, fondo: colores.errorFondo },
  desconocido: {
    icono: ICONOS.desconocido,
    color: colores.textoSecundario,
    fondo: colores.superficieSuave,
  },
};

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: espacio.xs,
    borderRadius: radio.chip,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.xs,
  },
  texto: {
    ...tipografia.secundario,
    fontWeight: '600',
    flexShrink: 1,
  },
});
