import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Chip } from '@/shared/ui';

import { testIdOpcion } from '../types';

export interface OpcionSelector<T extends string> {
  valor: T;
  etiqueta: string;
}

type Props<T extends string> = {
  etiqueta: string;
  valor: T | null;
  opciones: readonly OpcionSelector<T>[];
  onCambiar: (valor: T) => void;
  /** Prefijo estable de testID (`prestador-campo-<valor>`). */
  testID: string;
  ayuda?: string;
  error?: string;
  /** Bloquea el cambio (p. ej. modalidad de una renta). */
  deshabilitado?: boolean;
};

/** Selector de chips de una sola opción, accesible y reutilizable. */
export function SelectorOpciones<T extends string>({
  etiqueta,
  valor,
  opciones,
  onCambiar,
  testID,
  ayuda,
  error,
  deshabilitado = false,
}: Props<T>) {
  const pista = error ?? ayuda;

  return (
    <View style={estilos.contenedor}>
      <Text allowFontScaling style={estilos.etiqueta}>
        {etiqueta}
      </Text>
      <View style={estilos.opciones}>
        {opciones.map((opcion) => (
          <Chip
            deshabilitado={deshabilitado}
            etiqueta={opcion.etiqueta}
            key={opcion.valor}
            onPress={() => onCambiar(opcion.valor)}
            seleccionado={valor === opcion.valor}
            testID={testIdOpcion(testID, opcion.valor)}
          />
        ))}
      </View>
      {pista !== undefined ? (
        <Text
          allowFontScaling
          style={[estilos.pista, error !== undefined ? estilos.error : null]}
        >
          {pista}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  etiqueta: {
    ...tipografia.secundario,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
  opciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
  pista: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  error: {
    color: colores.errorTexto,
  },
});
