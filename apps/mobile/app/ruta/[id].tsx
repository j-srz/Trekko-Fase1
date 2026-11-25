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

  // Barra de acción inferior (DESIGN.md §6.9): costo/duración + CTA fijo.
  const pie =
    ruta === null ? undefined : (
      <View style={estilos.barra}>
        <View style={estilos.barraDatos}>
          <Text allowFontScaling style={estilos.costoTexto}>
            {textoCostoRuta(ruta.costoEstimado)}
          </Text>
          <Text allowFontScaling style={estilos.duracionTexto}>
            {textoDuracionRuta(ruta.duracionMin)}
          </Text>
        </View>
        <Boton
          cargando={usando}
          etiqueta={
            usando ? t('itinerarios.rutas.usando') : t('itinerarios.rutas.usar')
          }
          onPress={() => void onUsar()}
          testID={TESTID.rutaUsar}
        />
      </View>
    );

  return (
    <Pantalla conScroll pie={pie} titulo={t('itinerarios.rutas.titulo')}>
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

          <Text allowFontScaling style={estilos.meta}>
            {textoUsos(ruta.usos)}
          </Text>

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
              // Timeline vertical (DESIGN.md §6.11): guía verde + puntos.
              <View style={estilos.paradas}>
                <View style={estilos.guia} />
                {ruta.paradas.map((parada) => (
                  <View
                    key={claveParadaRuta(parada.orden, parada.poiId)}
                    style={estilos.paradaFila}
                  >
                    <View style={estilos.puntoColumna}>
                      <View style={estilos.punto} />
                    </View>
                    <View style={estilos.parada}>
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
                  </View>
                ))}
              </View>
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
  seccion: {
    gap: espacio.xs,
  },
  subtitulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  /** Contenedor del timeline, con línea guía verde continua. */
  paradas: {
    position: 'relative',
    gap: espacio.sm,
  },
  guia: {
    position: 'absolute',
    left: 7,
    top: espacio.md,
    bottom: espacio.md,
    width: 2,
    borderRadius: 999,
    backgroundColor: colores.verdeAventura,
    opacity: 0.4,
  },
  paradaFila: {
    flexDirection: 'row',
  },
  puntoColumna: {
    width: 16,
    alignItems: 'center',
  },
  punto: {
    width: 12,
    height: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colores.verdeAventura,
    backgroundColor: colores.superficie,
    marginTop: espacio.md + 2,
  },
  /** Tarjeta suave incrustada de la parada (DESIGN.md §6.11). */
  parada: {
    flex: 1,
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: radio.boton,
    backgroundColor: colores.superficieSuave,
  },
  paradaTitulo: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  /** Barra de acción inferior fija (fuera del scroll). */
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.md,
  },
  barraDatos: {
    flexShrink: 1,
    gap: espacio.xs,
  },
  costoTexto: {
    ...tipografia.subtitulo,
    fontWeight: '700',
    color: colores.verdeAventuraTexto,
  },
  duracionTexto: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
});
