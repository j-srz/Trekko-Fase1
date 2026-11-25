import { StyleSheet, View } from 'react-native';

import type { CategoriaPublica } from '@trekko/contracts';

import { espacio } from '@/core/theme/tokens';
import { Chip } from '@/shared/ui';

import { testIdCategoria } from '../types';

type Props = {
  categorias: CategoriaPublica[];
  seleccionadas: string[];
  onAlternar: (slug: string) => void;
};

/** Categorías multi-selección; el estado se anuncia con icono + `selected`. */
export function ChipsCategoria({ categorias, seleccionadas, onAlternar }: Props) {
  return (
    <View style={estilos.fila}>
      {categorias.map((categoria) => (
        <Chip
          key={categoria.slug}
          etiqueta={categoria.nombre}
          onPress={() => onAlternar(categoria.slug)}
          seleccionado={seleccionadas.includes(categoria.slug)}
          testID={testIdCategoria(categoria.slug)}
        />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
});
