import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton, Campo } from '@/shared/ui';

import type { DatosLugarForm, ErroresLugar } from '../services/lugar-form';
import {
  ESTADOS_LUGAR_NUEVO,
  PREFIJOS,
  TECLADO,
  TESTID,
  TIPO_BANNER,
  type HorarioEditor,
} from '../types';
import { BotonUbicacion } from './BotonUbicacion';
import { CampoContacto } from './CampoContacto';
import { CamposDireccion, type ValoresDireccion } from './CamposDireccion';
import { EditorHorario } from './EditorHorario';
import { etiquetaEstado } from './etiquetas';
import { SelectorOpciones } from './SelectorOpciones';

type Props = {
  inicial: DatosLugarForm;
  categorias: readonly CategoriaPublica[];
  municipios: readonly MunicipioPublico[];
  onGuardar: (datos: DatosLugarForm) => void;
  guardando: boolean;
  error: string | null;
  errores: ErroresLugar;
  etiquetaGuardar: string;
  etiquetaGuardando: string;
};

/** Formulario compartido por el alta y la edición de un lugar (E-48). */
export function FormularioLugar({
  inicial,
  categorias,
  municipios,
  onGuardar,
  guardando,
  error,
  errores,
  etiquetaGuardar,
  etiquetaGuardando,
}: Props) {
  const [datos, setDatos] = useState<DatosLugarForm>(inicial);

  function cambiar<K extends keyof DatosLugarForm>(
    campo: K,
    valor: DatosLugarForm[K],
  ) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  }

  const cambiarDireccion = (
    campo: keyof ValoresDireccion,
    valor: string,
  ) => {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  };

  const cambiarHorario = (horario: HorarioEditor) => {
    setDatos((actual) => ({ ...actual, horario }));
  };

  return (
    <View style={estilos.contenedor}>
      {error !== null ? (
        <Banner mensaje={error} tipo={TIPO_BANNER.error} titulo={t('comun.error')} />
      ) : null}

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.lugar.seccionGeneral')}
      </Text>
      <Campo
        error={errores.nombre}
        etiqueta={t('prestador.lugar.nombre')}
        onChangeText={(valor) => cambiar('nombre', valor)}
        testID={TESTID.lugarNombre}
        valor={datos.nombre}
      />
      <Campo
        etiqueta={t('prestador.lugar.descripcion')}
        onChangeText={(valor) => cambiar('descripcion', valor)}
        testID={TESTID.lugarDescripcion}
        valor={datos.descripcion}
      />
      {categorias.length === 0 || municipios.length === 0 ? (
        <Text allowFontScaling style={estilos.ayuda}>
          {t('prestador.lugar.catalogoVacio')}
        </Text>
      ) : null}
      <SelectorOpciones
        error={errores.categoriaSlug}
        etiqueta={t('prestador.lugar.categoria')}
        onCambiar={(valor) => cambiar('categoriaSlug', valor)}
        opciones={categorias.map((categoria) => ({
          valor: categoria.slug,
          etiqueta: categoria.nombre,
        }))}
        testID={TESTID.lugarCategoria}
        valor={datos.categoriaSlug.length === 0 ? null : datos.categoriaSlug}
      />
      <SelectorOpciones
        error={errores.municipioId}
        etiqueta={t('prestador.lugar.municipio')}
        onCambiar={(valor) => cambiar('municipioId', Number(valor))}
        opciones={municipios.map((municipio) => ({
          valor: String(municipio.id),
          etiqueta: municipio.nombre,
        }))}
        testID={TESTID.lugarMunicipio}
        valor={datos.municipioId === null ? null : String(datos.municipioId)}
      />

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.lugar.seccionDireccion')}
      </Text>
      <CamposDireccion
        onCambiar={cambiarDireccion}
        testIDPrefijo={PREFIJOS.lugar}
        valores={datos}
      />

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.lugar.seccionUbicacion')}
      </Text>
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            error={errores.ubicacion}
            etiqueta={t('prestador.lugar.latitud')}
            onChangeText={(valor) => cambiar('lat', valor)}
            testID={TESTID.lugarLat}
            tipoTeclado={TECLADO.decimal}
            valor={datos.lat}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            error={errores.ubicacion}
            etiqueta={t('prestador.lugar.longitud')}
            onChangeText={(valor) => cambiar('lng', valor)}
            testID={TESTID.lugarLng}
            tipoTeclado={TECLADO.decimal}
            valor={datos.lng}
          />
        </View>
      </View>
      <BotonUbicacion
        onUbicacion={(punto) => {
          setDatos((actual) => ({
            ...actual,
            lat: String(punto.lat),
            lng: String(punto.lng),
          }));
        }}
        testID={TESTID.lugarUsarUbicacion}
      />

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.lugar.seccionHorario')}
      </Text>
      <Text allowFontScaling style={estilos.ayuda}>
        {t('prestador.lugar.horarioAyuda')}
      </Text>
      <EditorHorario
        error={errores.horario}
        onCambiar={cambiarHorario}
        testIDPrefijo={PREFIJOS.horario}
        valor={datos.horario}
      />

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.lugar.seccionContacto')}
      </Text>
      <CampoContacto
        onTelefono={(valor) => cambiar('telefono', valor)}
        onWhatsapp={(valor) => cambiar('whatsapp', valor)}
        telefono={datos.telefono}
        testIDPrefijo={PREFIJOS.lugar}
        whatsapp={datos.whatsapp}
      />

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.lugar.seccionPublicacion')}
      </Text>
      <SelectorOpciones
        ayuda={t('prestador.lugar.estadoAyuda')}
        etiqueta={t('prestador.lugar.estado')}
        onCambiar={(valor) => cambiar('estado', valor)}
        opciones={ESTADOS_LUGAR_NUEVO.map((estado) => ({
          valor: estado,
          etiqueta: etiquetaEstado(estado),
        }))}
        testID={TESTID.lugarEstado}
        valor={datos.estado}
      />

      <Boton
        cargando={guardando}
        etiqueta={guardando ? etiquetaGuardando : etiquetaGuardar}
        onPress={() => onGuardar(datos)}
        testID={TESTID.lugarGuardar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  seccion: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    marginTop: espacio.sm,
  },
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  fila: {
    flexDirection: 'row',
    gap: espacio.md,
  },
  mitad: {
    flex: 1,
  },
});
