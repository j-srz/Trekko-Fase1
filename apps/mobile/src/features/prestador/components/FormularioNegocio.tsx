import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CategoriaPublica } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton, Campo } from '@/shared/ui';

import { PREFIJOS, TESTID, TIPO_BANNER } from '../types';
import { CampoContacto } from './CampoContacto';
import { SelectorOpciones } from './SelectorOpciones';

export interface ValoresNegocio {
  nombre: string;
  categoriaSlug: string;
  telefono: string;
  whatsapp: string;
}

type Props = {
  inicial: ValoresNegocio;
  categorias: readonly CategoriaPublica[];
  /** Nombre de la categoría actual al editar (el PATCH no la cambia). */
  categoriaActual?: string;
  esNuevo: boolean;
  onGuardar: (valores: ValoresNegocio) => void;
  guardando: boolean;
  error: string | null;
  errores: Record<string, string>;
  testIDNombre: string;
  testIDGuardar: string;
};

/** Alta y edición del negocio (E-48 / E-21). */
export function FormularioNegocio({
  inicial,
  categorias,
  categoriaActual,
  esNuevo,
  onGuardar,
  guardando,
  error,
  errores,
  testIDNombre,
  testIDGuardar,
}: Props) {
  const [valores, setValores] = useState<ValoresNegocio>(inicial);

  const cambiar = (campo: keyof ValoresNegocio, valor: string) => {
    setValores((actual) => ({ ...actual, [campo]: valor }));
  };

  return (
    <View style={estilos.contenedor}>
      {error !== null ? (
        <Banner mensaje={error} tipo={TIPO_BANNER.error} titulo={t('comun.error')} />
      ) : null}
      <Campo
        error={errores.nombre}
        etiqueta={t('prestador.negocio.nombre')}
        onChangeText={(valor) => cambiar('nombre', valor)}
        testID={testIDNombre}
        valor={valores.nombre}
      />
      {esNuevo ? (
        categorias.length === 0 ? (
          <>
            <Text allowFontScaling style={estilos.ayuda}>
              {t('prestador.negocio.categoriaVacia')}
            </Text>
            {errores.categoriaSlug !== undefined ? (
              <Text allowFontScaling style={estilos.error}>
                {errores.categoriaSlug}
              </Text>
            ) : null}
          </>
        ) : (
          <SelectorOpciones
            error={errores.categoriaSlug}
            etiqueta={t('prestador.negocio.categoria')}
            onCambiar={(slug) => cambiar('categoriaSlug', slug)}
            opciones={categorias.map((categoria) => ({
              valor: categoria.slug,
              etiqueta: categoria.nombre,
            }))}
            testID={TESTID.negocioCategoria}
            valor={
              valores.categoriaSlug.length === 0 ? null : valores.categoriaSlug
            }
          />
        )
      ) : categoriaActual !== undefined ? (
        <View style={estilos.categoriaActual}>
          <Text allowFontScaling style={estilos.etiqueta}>
            {t('prestador.negocio.categoria')}
          </Text>
          <Text allowFontScaling style={estilos.valor}>
            {categoriaActual}
          </Text>
        </View>
      ) : null}
      <CampoContacto
        errorTelefono={errores.telefono}
        errorWhatsapp={errores.whatsapp}
        onTelefono={(valor) => cambiar('telefono', valor)}
        onWhatsapp={(valor) => cambiar('whatsapp', valor)}
        telefono={valores.telefono}
        testIDPrefijo={PREFIJOS.negocio}
        whatsapp={valores.whatsapp}
      />
      <Boton
        cargando={guardando}
        etiqueta={
          guardando
            ? esNuevo
              ? t('prestador.negocio.creando')
              : t('prestador.negocio.actualizando')
            : esNuevo
              ? t('prestador.negocio.crear')
              : t('prestador.negocio.actualizar')
        }
        onPress={() => onGuardar(valores)}
        testID={testIDGuardar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
  categoriaActual: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacio.md,
  },
  etiqueta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  valor: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
    flexShrink: 1,
    textAlign: 'right',
  },
});
