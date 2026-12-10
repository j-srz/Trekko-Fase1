import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';
import {
  formatearDuracion,
  formatearMxn,
} from '@/features/itinerarios/formato';
import { useRuta } from '@/features/itinerarios/hooks/useRutas';
import { construirSegmentos } from '@/features/itinerarios/services/polyline';
import { TrazadoMapa } from '@/features/itinerarios/components/TrazadoMapa';
import {
  claveParadaRuta,
  ICONOS,
  ROLES,
  TESTID,
  TIPO_BANNER,
  VARIANTE,
} from '@/features/itinerarios/types';
import { esFechaCalendario, fechaLocalHoy } from '@/features/itinerarios/validacion';
import {
  Banner,
  Boton,
  Campo,
  Cargando,
  EstadoVacio,
  Icono,
  Pantalla,
  SinFoto,
  Tarjeta,
} from '@/shared/ui';

const ICONO_VOLVER = 'arrow-back-outline' as const;
const ICONO_UBICACION = 'location-outline' as const;
const TITULO_ITINERARIO = 'Itinerario';
const ETIQUETA_RECORRIDO = 'TU RECORRIDO';
const TEXTO_RUTA_COMPARTIDA = 'Ruta compartida por:';
const TEXTO_MUNICIPIO_PENDIENTE = 'Ubicación del municipio por confirmar';
const TEXTO_ALIAS_PENDIENTE = 'Alias no disponible';

function textoCostoParada(costo: number): string {
  return `${t('itinerarios.rutas.costo')}: ${formatearMxn(costo)}`;
}

function etiquetaVerFicha(nombre: string): string {
  return `${t('itinerarios.rutas.verFicha')}: ${nombre}`;
}

function textoAtribucion(atribucion: string): string {
  return `${atribucion} ${t('itinerarios.rutas.atribucionDetalle')}`;
}

/** Detalle de una ruta publicada y "Usar esta ruta" (FRONT-06 tarea 6). */
export default function PantallaRuta() {
  const parametros = useLocalSearchParams<{
    id?: string | string[];
    atribucion?: string | string[];
  }>();
  const router = useRouter();
  const { conectado } = useConectividad();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const atribucion = Array.isArray(parametros.atribucion)
    ? parametros.atribucion[0]
    : parametros.atribucion;
  const rutaId = id ?? '';
  const { ruta, cargando, usando, derivando, error, usar, derivar, recargar } =
    useRuta(rutaId, {
      conectado,
    });
  const [fecha, setFecha] = useState(fechaLocalHoy());
  const [errorFecha, setErrorFecha] = useState<string | undefined>(undefined);
  const segmentos = useMemo(
    () =>
      ruta === null
        ? []
        : construirSegmentos(
            ruta.paradas.map((parada) => ({
              poiId: parada.poiId,
              polyline: parada.polyline,
              lat: parada.lat,
              lng: parada.lng,
            })),
          ),
    [ruta],
  );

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

  const onDerivar = async () => {
    const derivada = await derivar();
    if (derivada !== null) {
      router.push({
        pathname: '/ruta/[id]',
        params: { id: derivada.id, atribucion: derivada.atribucion },
      });
    }
  };

  // Se conservan las acciones y testID actuales: solo «Usar esta ruta» tiene
  // comportamiento disponible en Fase 1.
  const pie =
    ruta === null ? undefined : (
      <View style={estilos.pie}>
        <Boton
          cargando={usando}
          etiqueta={
            usando ? t('itinerarios.rutas.usando') : t('itinerarios.rutas.usar')
          }
          onPress={() => void onUsar()}
          testID={TESTID.rutaUsar}
        />
        <Boton
          cargando={derivando}
          etiqueta={
            derivando
              ? t('itinerarios.rutas.derivando')
              : t('itinerarios.rutas.usarComoBase')
          }
          onPress={() => void onDerivar()}
          testID={TESTID.rutaDerivar}
          variante={VARIANTE.secundario}
        />
        <View style={estilos.accionesSecundarias}>
          {/* Guardar la ruta sin crear itinerario es Fase 2: no hay endpoint
              de favoritos (UI-01-08). */}
          <Boton
            deshabilitado
            etiqueta={t('itinerarios.rutas.guardar')}
            onPress={() => undefined}
            testID={TESTID.rutaGuardar}
            variante={VARIANTE.secundario}
          />
          {/* «Iniciar ruta» es el viaje activo (FRONT-10, Fase 2); todavía no
              existe la pantalla ni el endpoint. */}
          <Boton
            deshabilitado
            etiqueta={t('itinerarios.rutas.iniciar')}
            onPress={() => undefined}
            testID={TESTID.rutaIniciar}
            variante={VARIANTE.secundario}
          />
        </View>
      </View>
    );

  const etiquetaTipo =
    ruta?.tipo === 'original' ? t('itinerarios.originalsTitulo') : t('itinerarios.rutas.comunitaria');

  return (
    <Pantalla conScroll pie={pie}>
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
          <View style={estilos.hero}>
            {/* TODO: Conectar con DeepSeek - imagenUrl de portada de la ruta. */}
            <SinFoto alto={196} etiqueta={etiquetaTipo} icono={ICONOS.ruta} />
            <Pressable
              accessibilityLabel={t('itinerarios.volver')}
              accessibilityRole={ROLES.boton}
              onPress={() => router.back()}
              style={estilos.botonVolver}
            >
              <Icono color={colores.azulProfundo} name={ICONO_VOLVER} size={22} />
            </Pressable>
          </View>

          {atribucion !== undefined && atribucion.trim().length > 0 ? (
            <View testID={TESTID.rutaAtribucion}>
              <Banner
                mensaje={textoAtribucion(atribucion)}
                tipo={TIPO_BANNER.aviso}
                titulo={t('itinerarios.rutas.atribucionTitulo')}
              />
            </View>
          ) : null}

          <View style={estilos.encabezadoRuta}>
            <View style={estilos.chipTipo}>
              <Icono color={colores.azulProfundo} name={ICONOS.ruta} size={15} />
              <Text allowFontScaling style={estilos.textoChipTipo}>
                {etiquetaTipo}
              </Text>
            </View>
            {/* TODO: Conectar con DeepSeek - categoriaSlug de la ruta. */}
            <Text
              accessibilityRole={ROLES.encabezado}
              allowFontScaling
              style={estilos.titulo}
            >
              {ruta.titulo}
            </Text>
            {/* TODO: Conectar con DeepSeek - nombre del municipio y entidad federativa. */}
            <View style={estilos.ubicacion}>
              <Icono color={colores.textoSecundario} name={ICONO_UBICACION} size={17} />
              <Text allowFontScaling style={estilos.meta}>
                {TEXTO_MUNICIPIO_PENDIENTE}
              </Text>
            </View>
          </View>

          <View style={estilos.estadisticas}>
            <View style={estilos.estadistica}>
              <Text allowFontScaling style={estilos.estadisticaValor}>
                {String(ruta.paradas.length)}
              </Text>
              <Text allowFontScaling style={estilos.meta}>
                {t('itinerarios.rutas.destinos')}
              </Text>
            </View>
            <View style={estilos.estadistica}>
              <Text allowFontScaling style={estilos.estadisticaValor}>
                {formatearMxn(ruta.costoEstimado)}
              </Text>
              <Text allowFontScaling style={estilos.meta}>
                {t('itinerarios.rutas.costo')}
              </Text>
            </View>
            <View style={estilos.estadistica}>
              <Text allowFontScaling style={estilos.estadisticaValor}>
                {formatearDuracion(ruta.duracionMin)}
              </Text>
              <Text allowFontScaling style={estilos.meta}>
                {t('itinerarios.rutas.enTotal')}
              </Text>
            </View>
          </View>

          {ruta.descripcion !== null && ruta.descripcion.length > 0 ? (
            <Text allowFontScaling style={estilos.parrafo}>
              {ruta.descripcion}
            </Text>
          ) : null}

          <Tarjeta>
            <View style={estilos.encabezadoItinerario}>
              <View>
                <Text allowFontScaling style={estilos.eyebrow}>
                  {ETIQUETA_RECORRIDO}
                </Text>
                <Text
                  accessibilityRole={ROLES.encabezado}
                  allowFontScaling
                  style={estilos.subtitulo}
                >
                  {TITULO_ITINERARIO}
                </Text>
              </View>
            </View>
            {ruta.paradas.length === 0 ? (
              <Text allowFontScaling style={estilos.parrafo}>
                {t('itinerarios.rutas.sinParadas')}
              </Text>
            ) : (
              // TODO: Conectar con DeepSeek - dia, horaLlegada y trasladoMin por parada.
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
                      <View style={estilos.filaParadaTitulo}>
                        <Text allowFontScaling style={estilos.paradaTitulo}>
                          {parada.nombre}
                        </Text>
                        <View style={estilos.duracionPildora}>
                          <Text allowFontScaling style={estilos.duracionTexto}>
                            {formatearDuracion(parada.duracionVisitaMin)}
                          </Text>
                        </View>
                      </View>
                      <Text allowFontScaling style={estilos.meta}>
                        {textoCostoParada(parada.costoPromedio)}
                      </Text>
                      <Pressable
                        accessibilityLabel={etiquetaVerFicha(parada.nombre)}
                        accessibilityRole={ROLES.boton}
                        onPress={() => router.push(`/poi/${parada.poiId}`)}
                        style={estilos.enlaceFicha}
                      >
                        <Text allowFontScaling style={estilos.textoEnlace}>
                          {t('itinerarios.rutas.verFicha')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}
            <Campo
              ayuda={t('itinerarios.formulario.fechaAyuda')}
              error={errorFecha}
              etiqueta={t('itinerarios.rutas.fecha')}
              marcador={t('itinerarios.rutas.fechaMarcador')}
              onChangeText={setFecha}
              testID={TESTID.rutaFecha}
              valor={fecha}
            />
          </Tarjeta>

          {ruta.autor.nombre.length > 0 ? (
            <View style={estilos.autor}>
              <Text allowFontScaling style={estilos.tituloAutor}>
                {TEXTO_RUTA_COMPARTIDA}
              </Text>
              <View style={estilos.filaAutor}>
                <View style={estilos.avatarAutor}>
                  <Text allowFontScaling style={estilos.inicialesAutor}>
                    {ruta.autor.nombre.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={estilos.datosAutor}>
                  <Text allowFontScaling style={estilos.nombreAutor}>
                    {ruta.autor.nombre}
                  </Text>
                  {/* TODO: Conectar con DeepSeek - alias público del autor. */}
                  <Text allowFontScaling style={estilos.meta}>
                    {TEXTO_ALIAS_PENDIENTE}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          <Tarjeta>
            <Text
              accessibilityRole={ROLES.encabezado}
              allowFontScaling
              style={estilos.subtitulo}
            >
              {t('itinerarios.rutas.mapaTitulo')}
            </Text>
            <TrazadoMapa segmentos={segmentos} testID={TESTID.rutaTrazado} />
          </Tarjeta>

          {conectado === false ? (
            <Banner
              mensaje={t('itinerarios.rutas.offlineAviso')}
              tipo={TIPO_BANNER.aviso}
              titulo={t('comun.sinConexion')}
            />
          ) : null}
        </View>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.md,
    paddingBottom: espacio.xs,
  },
  hero: {
    position: 'relative',
  },
  botonVolver: {
    position: 'absolute',
    top: espacio.md,
    left: espacio.md,
    width: 48,
    height: 48,
    borderRadius: radio.chip,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  encabezadoRuta: {
    gap: espacio.sm,
  },
  chipTipo: {
    alignSelf: 'flex-start',
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.sm,
    borderRadius: radio.chip,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  textoChipTipo: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  ubicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  encabezadoItinerario: {
    marginBottom: espacio.sm,
  },
  eyebrow: {
    ...tipografia.etiqueta,
    color: colores.verdeAventuraTexto,
  },
  autor: {
    gap: espacio.sm,
  },
  tituloAutor: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  filaAutor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
  },
  avatarAutor: {
    width: 44,
    height: 44,
    borderRadius: radio.chip,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficieSuave,
  },
  inicialesAutor: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.azulProfundo,
  },
  datosAutor: {
    flex: 1,
    gap: 2,
  },
  nombreAutor: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  titulo: {
    ...tipografia.titulo,
    lineHeight: 30,
    color: colores.textoPrimario,
  },
  parrafo: {
    ...tipografia.secundario,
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
  paradas: {
    position: 'relative',
    gap: espacio.xs,
    marginBottom: espacio.md,
  },
  guia: {
    position: 'absolute',
    left: 8,
    top: espacio.lg,
    bottom: espacio.lg,
    width: 2,
    borderRadius: 999,
    backgroundColor: colores.verdeAventura,
    opacity: 0.4,
  },
  paradaFila: {
    flexDirection: 'row',
    gap: espacio.sm,
  },
  puntoColumna: {
    width: 18,
    alignItems: 'center',
  },
  punto: {
    width: 14,
    height: 14,
    borderRadius: 999,
    backgroundColor: colores.verdeAventura,
    borderWidth: 3,
    borderColor: colores.verdeSuave,
    marginTop: espacio.md,
  },
  parada: {
    flex: 1,
    gap: espacio.sm,
    paddingVertical: espacio.md,
    paddingHorizontal: espacio.sm,
    borderRadius: radio.boton,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  paradaTitulo: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
    flex: 1,
  },
  filaParadaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  duracionPildora: {
    maxWidth: 112,
    paddingHorizontal: espacio.xs,
    paddingVertical: 2,
    borderRadius: radio.chip,
    backgroundColor: colores.superficieSuave,
  },
  duracionTexto: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
  enlaceFicha: {
    minHeight: 36,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: espacio.xs,
  },
  textoEnlace: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.verdeAventuraTexto,
  },
  pie: {
    gap: espacio.sm,
  },
  accionesSecundarias: {
    flexDirection: 'row',
    gap: espacio.sm,
  },
  /** Estadísticas de la ruta: destinos, duración y costo (DESIGN.md §6.9). */
  estadisticas: {
    flexDirection: 'row',
    gap: espacio.sm,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    backgroundColor: colores.superficieSuave,
  },
  estadistica: {
    flex: 1,
    gap: 2,
  },
  estadisticaValor: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
});
