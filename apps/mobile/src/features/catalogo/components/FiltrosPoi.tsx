import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Boton, Campo, Chip } from '@/shared/ui';

import { contarFiltros } from '../filtros';
import {
  OPCIONES_TIEMPO,
  TECLADO,
  TESTID,
  TIPOS_DIRECTORIO,
  VARIANTE,
  testIdMunicipio,
  testIdTiempo,
  type FiltrosPoi as Filtros,
} from '../types';
import { ChipsCategoria } from './ChipsCategoria';

type Props = {
  filtros: Filtros;
  categorias: CategoriaPublica[];
  municipios: MunicipioPublico[];
  onCambiar: (parcial: Partial<Filtros>) => void;
  onAlternarCategoria: (slug: string) => void;
  onLimpiar: () => void;
};

/** Panel de filtros: categoría multi, municipio, costo máximo y tiempo. */
export function FiltrosPoi({
  filtros,
  categorias,
  municipios,
  onCambiar,
  onAlternarCategoria,
  onLimpiar,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  // El campo es controlado por los filtros: al limpiar desde fuera se vacía solo.
  const costoTexto = filtros.costoMax === null ? '' : String(filtros.costoMax);

  const activos = contarFiltros(filtros);
  const etiquetaBoton =
    activos > 0
      ? `${t('catalogo.filtros.titulo')} (${activos})`
      : t('catalogo.filtros.titulo');

  const cambiarCosto = (texto: string) => {
    const digitos = texto.replace(/\D/g, '');
    onCambiar({ costoMax: digitos.length === 0 ? null : Number(digitos) });
  };

  return (
    <View style={estilos.contenedor}>
      <Boton
        etiqueta={etiquetaBoton}
        onPress={() => setAbierto((valor) => !valor)}
        testID={TESTID.filtrosBoton}
        variante={VARIANTE.secundario}
      />

      {abierto ? (
        <View style={estilos.panel} testID={TESTID.filtrosPanel}>
          <View style={estilos.seccion}>
            <Text allowFontScaling style={estilos.tituloSeccion}>
              {t('catalogo.filtros.tipo')}
            </Text>
            <View style={estilos.fila}>
              {TIPOS_DIRECTORIO.map((opcion) => (
                <Chip
                  key={opcion.valor}
                  etiqueta={opcion.etiqueta}
                  onPress={() => onCambiar({ tipo: opcion.valor })}
                  seleccionado={filtros.tipo === opcion.valor}
                  testID={opcion.testID}
                />
              ))}
            </View>
          </View>

          {categorias.length > 0 ? (
            <View style={estilos.seccion}>
              <Text allowFontScaling style={estilos.tituloSeccion}>
                {t('catalogo.filtros.categorias')}
              </Text>
              <ChipsCategoria
                categorias={categorias}
                onAlternar={onAlternarCategoria}
                seleccionadas={filtros.categorias}
              />
            </View>
          ) : null}

          {municipios.length > 0 ? (
            <View style={estilos.seccion}>
              <Text allowFontScaling style={estilos.tituloSeccion}>
                {t('catalogo.filtros.municipio')}
              </Text>
              <View style={estilos.fila}>
                <Chip
                  etiqueta={t('catalogo.filtros.todos')}
                  onPress={() => onCambiar({ municipioId: null })}
                  seleccionado={filtros.municipioId === null}
                  testID={TESTID.filtroTodosMunicipios}
                />
                {municipios.map((municipio) => (
                  <Chip
                    key={municipio.id}
                    etiqueta={municipio.nombre}
                    onPress={() => onCambiar({ municipioId: municipio.id })}
                    seleccionado={filtros.municipioId === municipio.id}
                    testID={testIdMunicipio(municipio.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          <Campo
            ayuda={t('catalogo.filtros.costoMaximoAyuda')}
            etiqueta={t('catalogo.filtros.costoMaximo')}
            onChangeText={cambiarCosto}
            testID={TESTID.filtroCosto}
            tipoTeclado={TECLADO.numero}
            valor={costoTexto}
          />

          <View style={estilos.seccion}>
            <Text allowFontScaling style={estilos.tituloSeccion}>
              {t('catalogo.filtros.tiempoDisponible')}
            </Text>
            <View style={estilos.fila}>
              {OPCIONES_TIEMPO.map((opcion) => (
                <Chip
                  key={opcion.minutos ?? 'sin-limite'}
                  etiqueta={opcion.etiqueta}
                  onPress={() => onCambiar({ tiempoMaxMin: opcion.minutos })}
                  seleccionado={filtros.tiempoMaxMin === opcion.minutos}
                  testID={testIdTiempo(opcion.minutos)}
                />
              ))}
            </View>
            {filtros.tiempoMaxMin !== null ? (
              <Text allowFontScaling style={estilos.aviso}>
                {t('catalogo.filtros.tiempoAviso')}
              </Text>
            ) : null}
          </View>

          {activos > 0 ? (
            <Boton
              etiqueta={t('inicio.limpiarFiltros')}
              onPress={onLimpiar}
              variante={VARIANTE.texto}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.sm,
  },
  /** Panel elevado sobre el lienzo cálido (DESIGN.md §6.1). */
  panel: {
    gap: espacio.md,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  seccion: {
    gap: espacio.sm,
  },
  /** *Eyebrow* de sección en versalitas (DESIGN.md §3). */
  tituloSeccion: {
    ...tipografia.etiqueta,
    color: colores.textoSecundario,
  },
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
  aviso: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
});
