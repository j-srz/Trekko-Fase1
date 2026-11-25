import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, tipografia } from '@/core/theme/tokens';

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
      style={estilos.fila}
      testID={testID}
    >
      <Ionicons name={presentacion.icono} size={16} color={presentacion.color} />
      <Text allowFontScaling style={[estilos.texto, { color: presentacion.color }]}>
        {texto}
      </Text>
    </View>
  );
}

const PRESENTACION: Record<
  EstadoHorario,
  { icono: (typeof ICONOS)[keyof typeof ICONOS]; color: string }
> = {
  abierto: { icono: ICONOS.abierto, color: colores.verdeAventuraTexto },
  cerrado: { icono: ICONOS.cerrado, color: colores.errorTexto },
  desconocido: { icono: ICONOS.desconocido, color: colores.textoSecundario },
};

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  texto: {
    ...tipografia.secundario,
    fontWeight: '600',
    flexShrink: 1,
  },
});
