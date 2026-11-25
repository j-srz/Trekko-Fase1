import { useState, type PropsWithChildren } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { BotonesContacto } from '@/features/catalogo/components/BotonesContacto';
import { EstadoAbierto } from '@/features/catalogo/components/EstadoAbierto';
import {
  etiquetaDia,
  formatearCosto,
  formatearFechaCorta,
  textoDuracion,
  textoRangos,
  textoResenas,
} from '@/features/catalogo/formato';
import { usePoi } from '@/features/catalogo/hooks/usePoi';
import { abrirEnlace, enlaceMapa } from '@/features/catalogo/services/enlaces';
import {
  estadoDeHorario,
  excepcionesDe,
  ORDEN_DIAS,
  rangosDelDia,
} from '@/features/catalogo/services/horario';
import {
  ICONOS,
  REDIMENSION,
  ROLES,
  TESTID,
  TIPO_BANNER,
  VARIANTE,
  type PoiVista,
} from '@/features/catalogo/types';
import { Banner, Boton, Cargando, EstadoVacio, Icono, Pantalla } from '@/shared/ui';

function Seccion({ titulo, children }: PropsWithChildren<{ titulo: string }>) {
  return (
    <View style={estilos.seccion}>
      <Text
        accessibilityRole={ROLES.encabezado}
        allowFontScaling
        style={estilos.tituloSeccion}
      >
        {titulo}
      </Text>
      {children}
    </View>
  );
}

function FilaDato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={estilos.filaDato}>
      <Text allowFontScaling style={estilos.etiquetaDato}>
        {etiqueta}
      </Text>
      <Text allowFontScaling style={estilos.valorDato}>
        {valor}
      </Text>
    </View>
  );
}

function ContenidoFicha({ poi }: { poi: PoiVista }) {
  const [errorMapa, setErrorMapa] = useState<string | null>(null);
  const estado = estadoDeHorario(poi.horario);
  const horario = poi.horario;
  const fotos = poi.fotos.filter((foto) => /^https?:\/\//.test(foto));
  const excepciones = excepcionesDe(horario);
  const etiquetaFoto = `${t('catalogo.fotoDe')} ${poi.nombre}`;
  // El API devuelve `''` cuando el dato no existe; se trata como ausente.
  const descripcion = poi.descripcion?.trim() ?? '';
  const direccion = poi.direccion?.trim() ?? '';

  useAnuncioAccesible(errorMapa);

  const abrirMapa = async () => {
    const abierto = await abrirEnlace(enlaceMapa(poi.ubicacion));
    setErrorMapa(abierto ? null : t('catalogo.errorAlAbrirEnlace'));
  };

  return (
    <View style={estilos.contenido} testID={TESTID.ficha}>
      <View style={estilos.cabecera}>
        <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.nombre}>
          {poi.nombre}
        </Text>
        {poi.destacado ? (
          <View style={estilos.destacado}>
            <Icono color={colores.terracotaTexto} name={ICONOS.destacado} size={14} />
            <Text allowFontScaling style={estilos.destacadoTexto}>
              {t('catalogo.destacado')}
            </Text>
          </View>
        ) : null}
        <Text allowFontScaling style={estilos.categoria}>
          {poi.categoria.nombre}
        </Text>
        <EstadoAbierto estado={estado} />
        <Text allowFontScaling style={estilos.resenas}>
          {textoResenas(poi.puntuacionVisible, poi.numResenas)}
        </Text>
      </View>

      {fotos.length > 0 ? (
        <Seccion titulo={t('catalogo.fotos')}>
          <ScrollView
            contentContainerStyle={estilos.fotos}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {fotos.map((foto, indice) => (
              <Image
                accessibilityLabel={etiquetaFoto}
                key={String(indice)}
                resizeMode={REDIMENSION.cover}
                source={{ uri: foto }}
                style={estilos.foto}
              />
            ))}
          </ScrollView>
        </Seccion>
      ) : null}

      <Seccion titulo={t('catalogo.descripcion')}>
        <Text allowFontScaling style={estilos.parrafo}>
          {descripcion.length > 0 ? descripcion : t('catalogo.sinDescripcion')}
        </Text>
      </Seccion>

      <Seccion titulo={t('catalogo.horario')}>
        {horario === null ? (
          <Text allowFontScaling style={estilos.parrafo}>
            {t('catalogo.horarioNoDisponible')}
          </Text>
        ) : (
          ORDEN_DIAS.map((dia) => (
            <View key={dia} style={estilos.filaHorario}>
              <Text allowFontScaling style={estilos.diaHorario}>
                {etiquetaDia(dia)}
              </Text>
              <Text allowFontScaling style={estilos.rangoHorario}>
                {textoRangos(rangosDelDia(horario, dia))}
              </Text>
            </View>
          ))
        )}

        {excepciones.length > 0 ? (
          <View style={estilos.excepciones}>
            <Text allowFontScaling style={estilos.subtituloSeccion}>
              {t('catalogo.excepciones')}
            </Text>
            {excepciones.map(([fecha, rangos]) => (
              <View key={fecha} style={estilos.filaHorario}>
                <Text allowFontScaling style={estilos.diaHorario}>
                  {formatearFechaCorta(fecha)}
                </Text>
                <Text allowFontScaling style={estilos.rangoHorario}>
                  {textoRangos(rangos)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </Seccion>

      <Seccion titulo={t('catalogo.costoAproximado')}>
        <Text allowFontScaling style={estilos.parrafo}>
          {formatearCosto(poi.costoPromedio)}
        </Text>
      </Seccion>

      <Seccion titulo={t('catalogo.direccion')}>
        <Text allowFontScaling style={estilos.parrafo}>
          {direccion.length > 0 ? direccion : t('catalogo.sinDireccion')}
        </Text>
      </Seccion>

      {poi.duracionVisitaMin !== null ? (
        <FilaDato
          etiqueta={t('catalogo.duracion')}
          valor={textoDuracion(poi.duracionVisitaMin)}
        />
      ) : null}

      {poi.puntoSeguro === true ? (
        <View style={estilos.filaIcono}>
          <Icono color={colores.verdeAventuraTexto} name={ICONOS.puntoSeguro} size={18} />
          <Text allowFontScaling style={estilos.parrafo}>
            {t('catalogo.puntoSeguro')}
          </Text>
        </View>
      ) : null}

      {poi.negocio !== null ? (
        <View style={estilos.filaIcono}>
          {poi.negocio.verificado ? (
            <Icono color={colores.verdeAventuraTexto} name={ICONOS.verificado} size={18} />
          ) : null}
          <Text allowFontScaling style={estilos.parrafo}>
            {poi.negocio.nombre}
            {poi.negocio.verificado ? ` · ${t('catalogo.verificado')}` : ''}
          </Text>
        </View>
      ) : null}

      <BotonesContacto contacto={poi.contacto} enlaces={poi.enlaces} />

      <Boton
        etiqueta={t('catalogo.comoLlegar')}
        onPress={() => void abrirMapa()}
        testID={TESTID.fichaComoLlegar}
        variante={VARIANTE.secundario}
      />

      {errorMapa !== null ? (
        <Text allowFontScaling style={estilos.error} testID={TESTID.fichaErrorEnlace}>
          {errorMapa}
        </Text>
      ) : null}
    </View>
  );
}

/** Ficha de POI con horario, costo, ubicación y contacto directo. */
export default function PantallaPoi() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const poiId = id ?? '';
  const { poi, cargando, sinRed, error, recargar } = usePoi(poiId);

  const tituloVacio = sinRed ? t('comun.sinConexion') : t('catalogo.fichaNoEncontrada');
  const mensajeVacio = sinRed
    ? t('comun.sinConexionDetalle')
    : t('catalogo.fichaNoEncontradaDetalle');

  return (
    <Pantalla conScroll>
      <Boton
        etiqueta={t('catalogo.volver')}
        onPress={() => router.back()}
        testID={TESTID.fichaVolver}
        variante={VARIANTE.texto}
      />

      {sinRed && poi !== null ? (
        <Banner
          mensaje={t('comun.sinConexionDetalle')}
          tipo={TIPO_BANNER.aviso}
          titulo={t('comun.sinConexion')}
        />
      ) : null}

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      {cargando && poi === null ? (
        <Cargando testID={TESTID.fichaCargando} />
      ) : poi === null ? (
        <EstadoVacio
          mensaje={mensajeVacio}
          testID={TESTID.fichaVacia}
          titulo={tituloVacio}
        />
      ) : (
        <ContenidoFicha poi={poi} />
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.lg,
  },
  cabecera: {
    gap: espacio.xs,
  },
  nombre: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  categoria: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
  },
  resenas: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  destacado: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.xs,
    borderRadius: radio.chip,
    backgroundColor: colores.avisoFondo,
  },
  destacadoTexto: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.terracotaTexto,
  },
  seccion: {
    gap: espacio.xs,
  },
  tituloSeccion: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  subtituloSeccion: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  parrafo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  foto: {
    width: 160,
    height: 120,
    borderRadius: radio.tarjeta,
    backgroundColor: colores.borde,
  },
  fotos: {
    gap: espacio.sm,
  },
  filaHorario: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacio.md,
  },
  diaHorario: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  rangoHorario: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
    textAlign: 'right',
    flexShrink: 1,
  },
  excepciones: {
    gap: espacio.xs,
    paddingTop: espacio.sm,
  },
  filaDato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacio.md,
  },
  etiquetaDato: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  valorDato: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
    textAlign: 'right',
  },
  filaIcono: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
