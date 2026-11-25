import { ScrollView, StyleSheet, View } from 'react-native';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { Boton, Chip } from '@/shared/ui';

import { textoRadio } from '../formato';
import {
  RADIOS_M,
  RADIO_POR_DEFECTO_M,
  TECLADO_LISTA,
  TESTID,
  testIdCategoria,
  testIdMunicipio,
  testIdRadio,
  VARIANTE,
  type FiltrosMapa,
} from '../types';

type Props = {
  categorias: CategoriaPublica[];
  municipios: MunicipioPublico[];
  filtros: FiltrosMapa;
  hayUbicacion: boolean;
  onAlternarCategoria: (slug: string) => void;
  onCambiarFiltros: (parcial: Partial<FiltrosMapa>) => void;
  onSeleccionarMunicipio: (id: number | null) => void;
  onLimpiar: () => void;
};

function hayFiltrosActivos(filtros: FiltrosMapa): boolean {
  return (
    filtros.categorias.length > 0 ||
    filtros.soloAbiertos ||
    filtros.municipioId !== null ||
    filtros.radioM !== RADIO_POR_DEFECTO_M
  );
}

/**
 * Controles del mapa: categorías (multi), «Abierto ahora», radio y municipio
 * activo. El municipio elegido recentra el mapa y filtra los pines (tarea 4).
 */
export function ControlesFiltro({
  categorias,
  municipios,
  filtros,
  hayUbicacion,
  onAlternarCategoria,
  onCambiarFiltros,
  onSeleccionarMunicipio,
  onLimpiar,
}: Props) {
  return (
    <View style={estilos.contenedor} testID={TESTID.controles}>
      <ScrollView
        contentContainerStyle={estilos.fila}
        horizontal
        keyboardShouldPersistTaps={TECLADO_LISTA.persistente}
        showsHorizontalScrollIndicator={false}
      >
        {categorias.map((categoria) => (
          <Chip
            etiqueta={categoria.nombre}
            key={categoria.slug}
            onPress={() => onAlternarCategoria(categoria.slug)}
            seleccionado={filtros.categorias.includes(categoria.slug)}
            testID={testIdCategoria(categoria.slug)}
          />
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={estilos.fila}
        horizontal
        keyboardShouldPersistTaps={TECLADO_LISTA.persistente}
        showsHorizontalScrollIndicator={false}
      >
        <Chip
          etiqueta={t('mapa.filtros.abiertoAhora')}
          onPress={() => onCambiarFiltros({ soloAbiertos: !filtros.soloAbiertos })}
          seleccionado={filtros.soloAbiertos}
          testID={TESTID.filtroAbierto}
        />
        {RADIOS_M.map((metros) => (
          <Chip
            etiqueta={textoRadio(metros)}
            key={metros}
            onPress={() => onCambiarFiltros({ radioM: metros })}
            seleccionado={filtros.radioM === metros}
            testID={testIdRadio(metros)}
          />
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={estilos.fila}
        horizontal
        keyboardShouldPersistTaps={TECLADO_LISTA.persistente}
        showsHorizontalScrollIndicator={false}
      >
        {hayUbicacion ? (
          <Chip
            etiqueta={t('mapa.filtros.miUbicacion')}
            onPress={() => onSeleccionarMunicipio(null)}
            seleccionado={filtros.municipioId === null}
            testID={testIdMunicipio(null)}
          />
        ) : null}
        {municipios.map((municipio) => (
          <Chip
            etiqueta={municipio.nombre}
            key={municipio.id}
            onPress={() => onSeleccionarMunicipio(municipio.id)}
            seleccionado={filtros.municipioId === municipio.id}
            testID={testIdMunicipio(municipio.id)}
          />
        ))}
      </ScrollView>

      {hayFiltrosActivos(filtros) ? (
        <Boton
          etiqueta={t('mapa.filtros.limpiar')}
          onPress={onLimpiar}
          variante={VARIANTE.texto}
        />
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
    gap: espacio.sm,
    paddingVertical: 1,
  },
});
