import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Lugar } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton, Campo, Chip } from '@/shared/ui';

import { modalidadEfectiva, type DatosServicioForm, type ErroresServicio } from '../services/servicios.service';
import {
  CLASES_SERVICIO,
  ESTADOS_OFERTA,
  MODALIDADES_SERVICIO,
  PREFIJOS,
  TECLADO,
  TESTID,
  TIPO_BANNER,
  UNIDADES_PRECIO,
} from '../types';
import { BotonUbicacion } from './BotonUbicacion';
import { CampoContacto } from './CampoContacto';
import {
  etiquetaClase,
  etiquetaEstado,
  etiquetaModalidad,
  etiquetaUnidad,
} from './etiquetas';
import { SelectorOpciones } from './SelectorOpciones';

type Props = {
  inicial: DatosServicioForm;
  lugares: readonly Lugar[];
  onGuardar: (datos: DatosServicioForm) => void;
  guardando: boolean;
  error: string | null;
  errores: ErroresServicio;
  etiquetaGuardar: string;
  etiquetaGuardando: string;
};

/** Formulario de servicio con la regla de renta y la ubicación obligatoria. */
export function FormularioServicio({
  inicial,
  lugares,
  onGuardar,
  guardando,
  error,
  errores,
  etiquetaGuardar,
  etiquetaGuardando,
}: Props) {
  const [datos, setDatos] = useState<DatosServicioForm>(inicial);
  const modalidad = modalidadEfectiva(datos.clase, datos.modalidad);
  const esRenta = datos.clase === 'renta';
  const enSitio = modalidad === 'en_sitio';

  function cambiar<K extends keyof DatosServicioForm>(
    campo: K,
    valor: DatosServicioForm[K],
  ) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  }

  const cambiarClase = (clase: DatosServicioForm['clase']) => {
    setDatos((actual) => ({
      ...actual,
      clase,
      modalidad: clase === 'renta' ? 'en_sitio' : actual.modalidad,
    }));
  };

  const etiquetaPunto = enSitio
    ? ''
    : modalidad === 'punto_encuentro'
      ? t('prestador.servicio.puntoEncuentro')
      : t('prestador.servicio.puntoReferencia');
  const etiquetaLat = `${etiquetaPunto} · ${t('prestador.lugar.latitud')}`;
  const etiquetaLng = `${etiquetaPunto} · ${t('prestador.lugar.longitud')}`;

  return (
    <View style={estilos.contenedor}>
      {error !== null ? (
        <Banner mensaje={error} tipo={TIPO_BANNER.error} titulo={t('comun.error')} />
      ) : null}

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.servicio.seccionGeneral')}
      </Text>
      <Campo
        error={errores.nombre}
        etiqueta={t('prestador.servicio.nombre')}
        onChangeText={(valor) => cambiar('nombre', valor)}
        testID={TESTID.servicioNombre}
        valor={datos.nombre}
      />
      <Campo
        etiqueta={t('prestador.servicio.descripcion')}
        onChangeText={(valor) => cambiar('descripcion', valor)}
        testID={TESTID.servicioDescripcion}
        valor={datos.descripcion}
      />
      <SelectorOpciones
        etiqueta={t('prestador.servicio.clase')}
        onCambiar={cambiarClase}
        opciones={CLASES_SERVICIO.map((clase) => ({
          valor: clase,
          etiqueta: etiquetaClase(clase),
        }))}
        testID={TESTID.servicioClase}
        valor={datos.clase}
      />
      {esRenta ? (
        <>
          <Text
            allowFontScaling
            style={estilos.aviso}
            testID={TESTID.servicioRentaAviso}
          >
            {t('prestador.servicio.rentaAviso')}
          </Text>
          <SelectorOpciones
            deshabilitado
            etiqueta={t('prestador.servicio.modalidad')}
            onCambiar={() => undefined}
            opciones={MODALIDADES_SERVICIO.map((valor) => ({
              valor,
              etiqueta: etiquetaModalidad(valor),
            }))}
            testID={TESTID.servicioModalidad}
            valor={modalidad}
          />
        </>
      ) : (
        <SelectorOpciones
          etiqueta={t('prestador.servicio.modalidad')}
          onCambiar={(valor) => cambiar('modalidad', valor)}
          opciones={MODALIDADES_SERVICIO.map((valor) => ({
            valor,
            etiqueta: etiquetaModalidad(valor),
          }))}
          testID={TESTID.servicioModalidad}
          valor={modalidad}
        />
      )}

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.servicio.seccionUbicacion')}
      </Text>
      {enSitio ? (
        lugares.length === 0 ? (
          <>
            <Text allowFontScaling style={estilos.ayuda}>
              {t('prestador.lugar.sinNegocio')}
            </Text>
            {errores.lugarId !== undefined ? (
              <Text allowFontScaling style={estilos.error}>
                {errores.lugarId}
              </Text>
            ) : null}
          </>
        ) : (
          <SelectorOpciones
            error={errores.lugarId}
            etiqueta={t('prestador.servicio.lugar')}
            onCambiar={(valor) => cambiar('lugarId', valor)}
            opciones={lugares.map((lugar) => ({
              valor: lugar.id,
              etiqueta: lugar.nombre,
            }))}
            testID={TESTID.servicioLugar}
            valor={datos.lugarId}
          />
        )
      ) : (
        <>
          {modalidad === 'zona' || modalidad === 'a_domicilio' ? (
            <Text allowFontScaling style={estilos.ayuda}>
              {t('prestador.servicio.areaPendiente')}
            </Text>
          ) : null}
          <View style={estilos.fila}>
            <View style={estilos.mitad}>
              <Campo
                error={errores.puntoEncuentro}
                etiqueta={etiquetaLat}
                onChangeText={(valor) => cambiar('puntoLat', valor)}
                testID={TESTID.servicioLat}
                tipoTeclado={TECLADO.decimal}
                valor={datos.puntoLat}
              />
            </View>
            <View style={estilos.mitad}>
              <Campo
                error={errores.puntoEncuentro}
                etiqueta={etiquetaLng}
                onChangeText={(valor) => cambiar('puntoLng', valor)}
                testID={TESTID.servicioLng}
                tipoTeclado={TECLADO.decimal}
                valor={datos.puntoLng}
              />
            </View>
          </View>
          <BotonUbicacion
            onUbicacion={(punto) => {
              setDatos((actual) => ({
                ...actual,
                puntoLat: String(punto.lat),
                puntoLng: String(punto.lng),
              }));
            }}
            testID={TESTID.servicioUsarUbicacion}
          />
        </>
      )}

      <Text allowFontScaling style={estilos.seccion}>
        {t('prestador.servicio.seccionDetalles')}
      </Text>
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            error={errores.duracionMin}
            etiqueta={t('prestador.servicio.duracionMin')}
            onChangeText={(valor) => cambiar('duracionMin', valor)}
            testID={TESTID.servicioDuracionMin}
            tipoTeclado={TECLADO.numero}
            valor={datos.duracionMin}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            error={errores.duracionMax}
            etiqueta={t('prestador.servicio.duracionMax')}
            onChangeText={(valor) => cambiar('duracionMax', valor)}
            testID={TESTID.servicioDuracionMax}
            tipoTeclado={TECLADO.numero}
            valor={datos.duracionMax}
          />
        </View>
      </View>
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            error={errores.precio}
            etiqueta={t('prestador.servicio.precio')}
            onChangeText={(valor) => cambiar('precio', valor)}
            testID={TESTID.servicioPrecio}
            tipoTeclado={TECLADO.decimal}
            valor={datos.precio}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            error={errores.capacidad}
            etiqueta={t('prestador.servicio.capacidad')}
            onChangeText={(valor) => cambiar('capacidad', valor)}
            testID={TESTID.servicioCapacidad}
            tipoTeclado={TECLADO.numero}
            valor={datos.capacidad}
          />
        </View>
      </View>
      <SelectorOpciones
        etiqueta={t('prestador.servicio.unidadPrecio')}
        onCambiar={(valor) => cambiar('unidadPrecio', valor)}
        opciones={UNIDADES_PRECIO.map((valor) => ({
          valor,
          etiqueta: etiquetaUnidad(valor),
        }))}
        testID={TESTID.servicioUnidad}
        valor={datos.unidadPrecio}
      />
      <Campo
        etiqueta={t('prestador.servicio.idiomas')}
        onChangeText={(valor) => cambiar('idiomas', valor)}
        testID={TESTID.servicioIdiomas}
        valor={datos.idiomas}
      />
      <Campo
        ayuda={t('prestador.servicio.incluyeAyuda')}
        etiqueta={t('prestador.servicio.incluye')}
        onChangeText={(valor) => cambiar('incluye', valor)}
        testID={TESTID.servicioIncluye}
        valor={datos.incluye}
      />
      <Chip
        etiqueta={t('prestador.servicio.requiereReserva')}
        onPress={() => cambiar('requiereReserva', !datos.requiereReserva)}
        seleccionado={datos.requiereReserva}
        testID={TESTID.servicioReserva}
      />
      <Campo
        ayuda={t('prestador.servicio.temporadaAyuda')}
        etiqueta={t('prestador.servicio.temporada')}
        onChangeText={(valor) => cambiar('temporada', valor)}
        testID={TESTID.servicioTemporada}
        valor={datos.temporada}
      />
      <SelectorOpciones
        etiqueta={t('prestador.servicio.estado')}
        onCambiar={(valor) => cambiar('estado', valor)}
        opciones={ESTADOS_OFERTA.map((valor) => ({
          valor,
          etiqueta: etiquetaEstado(valor),
        }))}
        testID={TESTID.servicioEstado}
        valor={datos.estado}
      />
      <CampoContacto
        onTelefono={(valor) => cambiar('telefono', valor)}
        onWhatsapp={(valor) => cambiar('whatsapp', valor)}
        telefono={datos.telefono}
        testIDPrefijo={PREFIJOS.servicio}
        whatsapp={datos.whatsapp}
      />

      <Boton
        cargando={guardando}
        etiqueta={guardando ? etiquetaGuardando : etiquetaGuardar}
        onPress={() => onGuardar(datos)}
        testID={TESTID.servicioGuardar}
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
  aviso: {
    ...tipografia.secundario,
    color: colores.terracotaTexto,
    backgroundColor: colores.avisoFondo,
    padding: espacio.sm,
    borderRadius: 8,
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
