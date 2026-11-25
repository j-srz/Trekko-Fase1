import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import {
  textoAutorRuta,
  textoCostoRuta,
  textoDetalleParadaRuta,
  textoDuracionRuta,
  textoParadaRuta,
  textoUsos,
} from '@/features/itinerarios/formato';
import { useRuta } from '@/features/itinerarios/hooks/useRutas';
import {
  claveParadaRuta,
  ROLES,
  TESTID,
  TIPO_BANNER,
  VARIANTE,
} from '@/features/itinerarios/types';
import { esFechaCalendario, fechaLocalHoy } from '@/features/itinerarios/validacion';
import { Banner, Boton, Campo, Cargando, EstadoVacio, Pantalla } from '@/shared/ui';

/** Detalle de una ruta publicada y "Usar esta ruta" (FRONT-06 tarea 6). */
export default function PantallaRuta() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { conectado } = useConectividad();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const rutaId = id ?? '';
  const { ruta, cargando, usando, error, usar, recargar } = useRuta(rutaId, {
    conectado,
  });
  const [fecha, setFecha] = useState(fechaLocalHoy());
  const [errorFecha, setErrorFecha] = useState<string | undefined>(undefined);

  const onUsar = async () => {
    const hoy = fechaLocalHoy();
    if (!esFechaCalendario(fecha)) {
      setErrorFecha(t('itinerarios.validacion.fechaInvalida'));
      return;
    }
    if (fecha < hoy) {
      setErrorFecha(t('itinerarios.validacion.fechaPasada'));
      return;
    }
    setErrorFecha(undefined);
    const guardado = await usar(fecha);
    if (guardado !== null) {
      router.replace(`/itinerario/${guardado.id}`);
    }
  };

  return (
    <Pantalla conScroll titulo={t('itinerarios.rutas.titulo')}>
      <Boton
        etiqueta={t('itinerarios.volver')}
        onPress={() => router.back()}
        variante={VARIANTE.texto}
      />

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      {cargando && ruta === null ? (
        <Cargando mensaje={t('itinerarios.rutas.cargando')} />
      ) : ruta === null ? (
        <EstadoVacio
          mensaje={t('itinerarios.rutas.noEncontradaDetalle')}
          testID={TESTID.rutaVacia}
          titulo={t('itinerarios.rutas.noEncontrada')}
        />
      ) : (
        <View style={estilos.contenido} testID={TESTID.rutaDetalle}>
          <Text
            accessibilityRole={ROLES.encabezado}
            allowFontScaling
            style={estilos.titulo}
          >
            {ruta.titulo}
          </Text>
          {ruta.descripcion !== null && ruta.descripcion.length > 0 ? (
            <Text allowFontScaling style={estilos.parrafo}>
              {ruta.descripcion}
            </Text>
          ) : null}

          {ruta.autor.nombre.length > 0 ? (
            <Text allowFontScaling style={estilos.meta}>
              {textoAutorRuta(ruta.autor.nombre)}
            </Text>
          ) : null}

          <View style={estilos.resumen}>
            <Text allowFontScaling style={estilos.meta}>
              {textoCostoRuta(ruta.costoEstimado)}
            </Text>
            <Text allowFontScaling style={estilos.meta}>
              {textoDuracionRuta(ruta.duracionMin)}
            </Text>
            <Text allowFontScaling style={estilos.meta}>
              {textoUsos(ruta.usos)}
            </Text>
          </View>

          <View style={estilos.seccion}>
            <Text
              accessibilityRole={ROLES.encabezado}
              allowFontScaling
              style={estilos.subtitulo}
            >
              {t('itinerarios.rutas.paradas')}
            </Text>
            {ruta.paradas.length === 0 ? (
              <Text allowFontScaling style={estilos.parrafo}>
                {t('itinerarios.rutas.sinParadas')}
              </Text>
            ) : (
              ruta.paradas.map((parada) => (
                <View
                  key={claveParadaRuta(parada.orden, parada.poiId)}
                  style={estilos.parada}
                >
                  <Text allowFontScaling style={estilos.paradaTitulo}>
                    {textoParadaRuta(parada.orden, parada.nombre)}
                  </Text>
                  <Text allowFontScaling style={estilos.meta}>
                    {textoDetalleParadaRuta(
                      parada.duracionVisitaMin,
                      parada.costoPromedio,
                    )}
                  </Text>
                  <Boton
                    etiqueta={t('itinerarios.rutas.verFicha')}
                    onPress={() => router.push(`/poi/${parada.poiId}`)}
                    variante={VARIANTE.texto}
                  />
                </View>
              ))
            )}
          </View>

          {conectado === false ? (
            <Banner
              mensaje={t('itinerarios.rutas.offlineAviso')}
              tipo={TIPO_BANNER.aviso}
              titulo={t('comun.sinConexion')}
            />
          ) : null}

          <Campo
            ayuda={t('itinerarios.formulario.fechaAyuda')}
            error={errorFecha}
            etiqueta={t('itinerarios.rutas.fecha')}
            marcador={t('itinerarios.rutas.fechaMarcador')}
            onChangeText={setFecha}
            testID={TESTID.rutaFecha}
            valor={fecha}
          />

          <Boton
            cargando={usando}
            etiqueta={
              usando
                ? t('itinerarios.rutas.usando')
                : t('itinerarios.rutas.usar')
            }
            onPress={() => void onUsar()}
            testID={TESTID.rutaUsar}
            variante={VARIANTE.primario}
          />
        </View>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.md,
  },
  titulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  parrafo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  meta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  resumen: {
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  seccion: {
    gap: espacio.xs,
  },
  subtitulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  parada: {
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  paradaTitulo: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
});
