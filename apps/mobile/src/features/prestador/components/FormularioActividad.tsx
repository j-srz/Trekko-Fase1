import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Lugar, Servicio } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton, Campo, Chip } from '@/shared/ui';

import type {
  DatosActividadForm,
  ErroresActividad,
  OrigenActividad,
} from '../services/actividades.service';
import {
  DIFICULTADES_ACTIVIDAD,
  ESTADOS_OFERTA,
  MODOS_ACTIVIDAD,
  TECLADO,
  TESTID,
  TIPO_BANNER,
} from '../types';
import {
  etiquetaDificultad,
  etiquetaEstado,
  etiquetaModo,
} from './etiquetas';
import { SelectorOpciones } from './SelectorOpciones';

type Props = {
  inicial: DatosActividadForm;
  lugares: readonly Lugar[];
  servicios: readonly Servicio[];
  onGuardar: (datos: DatosActividadForm) => void;
  guardando: boolean;
  error: string | null;
  errores: ErroresActividad;
  etiquetaGuardar: string;
  etiquetaGuardando: string;
};

export function FormularioActividad({
  inicial,
  lugares,
  servicios,
  onGuardar,
  guardando,
  error,
  errores,
  etiquetaGuardar,
  etiquetaGuardando,
}: Props) {
  const [datos, setDatos] = useState<DatosActividadForm>(inicial);

  function cambiar<K extends keyof DatosActividadForm>(
    campo: K,
    valor: DatosActividadForm[K],
  ) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  }

  const cambiarOrigen = (origen: OrigenActividad) => {
    setDatos((actual) => ({ ...actual, origen }));
  };

  const opcionesOrigen =
    datos.origen === 'lugar'
      ? lugares.map((lugar) => ({ valor: lugar.id, etiqueta: lugar.nombre }))
      : servicios.map((servicio) => ({
          valor: servicio.id,
          etiqueta: servicio.nombre,
        }));

  return (
    <View style={estilos.contenedor}>
      {error !== null ? (
        <Banner mensaje={error} tipo={TIPO_BANNER.error} titulo={t('comun.error')} />
      ) : null}

      <Campo
        error={errores.nombre}
        etiqueta={t('prestador.actividad.nombre')}
        onChangeText={(valor) => cambiar('nombre', valor)}
        testID={TESTID.actividadNombre}
        valor={datos.nombre}
      />
      <Campo
        etiqueta={t('prestador.actividad.descripcion')}
        onChangeText={(valor) => cambiar('descripcion', valor)}
        testID={TESTID.actividadDescripcion}
        valor={datos.descripcion}
      />
      <SelectorOpciones
        etiqueta={t('prestador.actividad.modo')}
        onCambiar={(valor) => cambiar('modo', valor)}
        opciones={MODOS_ACTIVIDAD.map((valor) => ({
          valor,
          etiqueta: etiquetaModo(valor),
        }))}
        testID={TESTID.actividadModo}
        valor={datos.modo}
      />

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.actividad.origen')}
      </Text>
      <Text allowFontScaling style={estilos.ayuda}>
        {t('prestador.actividad.origenAyuda')}
      </Text>
      <SelectorOpciones
        etiqueta={t('prestador.actividad.origen')}
        onCambiar={cambiarOrigen}
        opciones={[
          { valor: 'lugar', etiqueta: t('prestador.actividad.lugar') },
          { valor: 'servicio', etiqueta: t('prestador.actividad.servicio') },
        ]}
        testID={TESTID.actividadOrigen}
        valor={datos.origen}
      />
      {opcionesOrigen.length === 0 ? (
        <>
          <Text allowFontScaling style={estilos.ayuda}>
            {t('prestador.actividad.sinOpciones')}
          </Text>
          {errores.origen !== undefined ? (
            <Text allowFontScaling style={estilos.error}>
              {errores.origen}
            </Text>
          ) : null}
        </>
      ) : (
        <SelectorOpciones
          error={errores.origen}
          etiqueta={
            datos.origen === 'lugar'
              ? t('prestador.actividad.lugar')
              : t('prestador.actividad.servicio')
          }
          onCambiar={(valor) =>
            datos.origen === 'lugar'
              ? cambiar('lugarId', valor)
              : cambiar('servicioId', valor)
          }
          opciones={opcionesOrigen}
          testID={TESTID.actividadReferencia}
          valor={datos.origen === 'lugar' ? datos.lugarId : datos.servicioId}
        />
      )}

      <SelectorOpciones
        etiqueta={t('prestador.actividad.dificultad')}
        onCambiar={(valor) => cambiar('dificultad', valor)}
        opciones={DIFICULTADES_ACTIVIDAD.map((valor) => ({
          valor,
          etiqueta: etiquetaDificultad(valor),
        }))}
        testID={TESTID.actividadDificultad}
        valor={datos.dificultad}
      />
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            error={errores.duracionMin}
            etiqueta={t('prestador.actividad.duracionMin')}
            onChangeText={(valor) => cambiar('duracionMin', valor)}
            testID={TESTID.actividadDuracionMin}
            tipoTeclado={TECLADO.numero}
            valor={datos.duracionMin}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            error={errores.duracionMax}
            etiqueta={t('prestador.actividad.duracionMax')}
            onChangeText={(valor) => cambiar('duracionMax', valor)}
            testID={TESTID.actividadDuracionMax}
            tipoTeclado={TECLADO.numero}
            valor={datos.duracionMax}
          />
        </View>
      </View>
      <Campo
        etiqueta={t('prestador.actividad.temporada')}
        onChangeText={(valor) => cambiar('temporada', valor)}
        testID={TESTID.actividadTemporada}
        valor={datos.temporada}
      />
      <Chip
        etiqueta={t('prestador.actividad.requiereEquipo')}
        onPress={() => cambiar('requiereEquipo', !datos.requiereEquipo)}
        seleccionado={datos.requiereEquipo}
        testID={TESTID.actividadEquipo}
      />
      <Text allowFontScaling style={estilos.ayuda}>
        {t('prestador.actividad.equipoAyuda')}
      </Text>
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            error={errores.edadMin}
            etiqueta={t('prestador.actividad.edadMin')}
            onChangeText={(valor) => cambiar('edadMin', valor)}
            testID={TESTID.actividadEdad}
            tipoTeclado={TECLADO.numero}
            valor={datos.edadMin}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            error={errores.costo}
            etiqueta={t('prestador.actividad.costo')}
            onChangeText={(valor) => cambiar('costo', valor)}
            testID={TESTID.actividadCosto}
            tipoTeclado={TECLADO.decimal}
            valor={datos.costo}
          />
        </View>
      </View>
      <SelectorOpciones
        etiqueta={t('prestador.actividad.estado')}
        onCambiar={(valor) => cambiar('estado', valor)}
        opciones={ESTADOS_OFERTA.map((valor) => ({
          valor,
          etiqueta: etiquetaEstado(valor),
        }))}
        testID={TESTID.actividadEstado}
        valor={datos.estado}
      />

      <Boton
        cargando={guardando}
        etiqueta={guardando ? etiquetaGuardando : etiquetaGuardar}
        onPress={() => onGuardar(datos)}
        testID={TESTID.actividadGuardar}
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
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
  fila: {
    flexDirection: 'row',
    gap: espacio.md,
  },
  mitad: {
    flex: 1,
  },
});
