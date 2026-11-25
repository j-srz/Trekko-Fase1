import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Boton, Campo, Chip, Tarjeta } from '@/shared/ui';

import {
  ROLES,
  REGION_VIVA,
  TECLADO,
  TESTID,
  testIdCategoria,
  testIdMunicipio,
  VARIANTE,
} from '../types';
import type { ErroresFormulario, ValoresFormulario } from '../types';

type Props = {
  valores: ValoresFormulario;
  errores: ErroresFormulario;
  municipios: MunicipioPublico[];
  categorias: CategoriaPublica[];
  cargando: boolean;
  generando: boolean;
  catalogosVacios: boolean;
  onCambiar: (parcial: Partial<ValoresFormulario>) => void;
  onAlternarInteres: (slug: string) => void;
  onGenerar: () => void;
};

/** Formulario de E-12 con validación local (FRONT-06 tarea 1). */
export function FormularioItinerario({
  valores,
  errores,
  municipios,
  categorias,
  cargando,
  generando,
  catalogosVacios,
  onCambiar,
  onAlternarInteres,
  onGenerar,
}: Props) {
  useAnuncioAccesible(
    catalogosVacios
      ? t('itinerarios.validacion.catalogoVacio')
      : errores.municipioId ?? null,
  );

  return (
    <View style={estilos.contenedor} testID={TESTID.formulario}>
      {/* Formulario en tarjeta elevada (DESIGN.md §7, fila Itinerarios). */}
      <Tarjeta>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {t('itinerarios.formulario.titulo')}
      </Text>

      {cargando ? (
        <Text allowFontScaling style={estilos.mensaje}>
          {t('comun.cargando')}
        </Text>
      ) : null}

      {catalogosVacios ? (
        <Text
          accessibilityLiveRegion={REGION_VIVA.asertiva}
          allowFontScaling
          style={estilos.error}
        >
          {t('itinerarios.validacion.catalogoVacio')}
        </Text>
      ) : null}

      <View style={estilos.seccion}>
        <Text allowFontScaling style={estilos.etiqueta}>
          {t('itinerarios.formulario.municipio')}
        </Text>
        <ScrollView
          contentContainerStyle={estilos.chips}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {municipios.map((municipio) => (
            <Chip
              etiqueta={municipio.nombre}
              key={municipio.id}
              onPress={() => onCambiar({ municipioId: municipio.id })}
              seleccionado={valores.municipioId === municipio.id}
              testID={testIdMunicipio(municipio.id)}
            />
          ))}
        </ScrollView>
        {errores.municipioId !== undefined ? (
          <Text
            accessibilityLiveRegion={REGION_VIVA.asertiva}
            allowFontScaling
            style={estilos.error}
          >
            {errores.municipioId}
          </Text>
        ) : null}
      </View>

      <Campo
        ayuda={t('itinerarios.formulario.fechaAyuda')}
        error={errores.fecha}
        etiqueta={t('itinerarios.formulario.fecha')}
        marcador={t('itinerarios.formulario.fechaMarcador')}
        onChangeText={(fecha) => onCambiar({ fecha })}
        testID={TESTID.fecha}
        valor={valores.fecha}
      />

      <Campo
        ayuda={t('itinerarios.formulario.duracionAyuda')}
        error={errores.duracionHoras}
        etiqueta={t('itinerarios.formulario.duracion')}
        onChangeText={(duracionHoras) => onCambiar({ duracionHoras })}
        testID={TESTID.duracion}
        tipoTeclado={TECLADO.numero}
        valor={valores.duracionHoras}
      />

      <Campo
        ayuda={t('itinerarios.formulario.presupuestoAyuda')}
        error={errores.presupuestoMxn}
        etiqueta={t('itinerarios.formulario.presupuesto')}
        onChangeText={(presupuestoMxn) => onCambiar({ presupuestoMxn })}
        testID={TESTID.presupuesto}
        tipoTeclado={TECLADO.decimal}
        valor={valores.presupuestoMxn}
      />

      <View style={estilos.seccion}>
        <Text allowFontScaling style={estilos.etiqueta}>
          {t('itinerarios.formulario.intereses')}
        </Text>
        <Text allowFontScaling style={estilos.ayuda}>
          {t('itinerarios.formulario.interesesAyuda')}
        </Text>
        <View style={estilos.chipsEnvueltos}>
          {categorias.map((categoria) => (
            <Chip
              etiqueta={categoria.nombre}
              key={categoria.slug}
              onPress={() => onAlternarInteres(categoria.slug)}
              seleccionado={valores.intereses.includes(categoria.slug)}
              testID={testIdCategoria(categoria.slug)}
            />
          ))}
        </View>
      </View>

      <View style={estilos.opciones}>
        <Chip
          etiqueta={t('itinerarios.formulario.incluirHospedaje')}
          onPress={() =>
            onCambiar({ incluirHospedaje: !valores.incluirHospedaje })
          }
          seleccionado={valores.incluirHospedaje}
        />
        <Chip
          etiqueta={t('itinerarios.formulario.dividirDias')}
          onPress={() =>
            onCambiar({ permitirDividirDias: !valores.permitirDividirDias })
          }
          seleccionado={valores.permitirDividirDias}
        />
      </View>

      <Boton
        cargando={generando}
        deshabilitado={catalogosVacios || cargando}
        etiqueta={
          generando
            ? t('itinerarios.formulario.generando')
            : t('itinerarios.formulario.generar')
        }
        onPress={onGenerar}
        testID={TESTID.generar}
        variante={VARIANTE.primario}
      />
      </Tarjeta>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  titulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  mensaje: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  seccion: {
    gap: espacio.xs,
  },
  /** *Eyebrow* de sección en versalitas (DESIGN.md §3). */
  etiqueta: {
    ...tipografia.etiqueta,
    color: colores.textoSecundario,
  },
  ayuda: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
  chips: {
    gap: espacio.xs,
    paddingVertical: espacio.xs,
  },
  chipsEnvueltos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.xs,
  },
  opciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.xs,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
