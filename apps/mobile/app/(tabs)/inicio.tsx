import { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { PoiTarjeta } from '@/features/catalogo/components/PoiTarjeta';
import { formatearFechaSincronizacion } from '@/features/catalogo/formato';
import {
  ICONOS,
  ROLES,
  TIPO_BANNER,
  TESTID,
  type PoiVista,
} from '@/features/catalogo/types';
import { RutasDestacadas } from '@/features/inicio/components/RutasDestacadas';
import { useInicio } from '@/features/inicio/hooks/useInicio';
import { Banner, Cargando, EstadoVacio, Icono, Pantalla } from '@/shared/ui';

/** Lugares por carrusel: el carrusel no es una lista larga (la lista completa está en Directorio). */
const LIMITE_CARRUSEL = 8;
const SLUG_HOSPEDAJE = 'hospedaje';
const MARCADOR_BUSQUEDA = 'Buscar destinos, rutas...';
const CAPITALIZACION = { normal: 'none' } as const;

/**
 * Inicio (UI-01): buscador, chips de categoría, carrusel «Lugares para
 * descubrir», rutas recomendadas y «Dónde hospedarte». Usa los mismos datos
 * locales que el Directorio; la lista completa está en esa pestaña.
 */
export default function PantallaInicio() {
  const router = useRouter();
  const {
    pois,
    todos,
    cargando,
    error,
    ultimaSincronizacion,
    recargar,
    filtros,
    cambiarFiltros,
    alternarCategoria,
    limpiarFiltros,
    categorias,
    conectado,
    hayFiltrosActivos,
  } = useInicio();

  const abrirPoi = useCallback(
    (id: string) => {
      router.push(`/poi/${id}`);
    },
    [router],
  );

  const lugares = useMemo(
    () =>
      [...pois]
        .sort((a, b) => Number(b.destacado) - Number(a.destacado))
        .slice(0, LIMITE_CARRUSEL),
    [pois],
  );

  const hospedajes = useMemo(
    () =>
      pois.filter((poi) => poi.categoria.slug === SLUG_HOSPEDAJE).slice(0, LIMITE_CARRUSEL),
    [pois],
  );

  const fechaSync = formatearFechaSincronizacion(ultimaSincronizacion);
  const mensajeOffline =
    fechaSync === null ? t('inicio.sinSincronizar') : `${t('inicio.datosDel')} ${fechaSync}`;

  const sinCategoria = filtros.categorias.length === 0;

  const carrusel = (lista: PoiVista[], tipo: 'lugar' | 'hospedaje') => (
    <ScrollView
      contentContainerStyle={[
        estilos.carrusel,
        tipo === 'hospedaje' ? estilos.carruselHospedaje : null,
      ]}
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {lista.map((poi) => (
        <View
          key={poi.id}
          style={[estilos.carta, tipo === 'hospedaje' ? estilos.cartaHospedaje : null]}
        >
          <PoiTarjeta onPress={abrirPoi} poi={poi} />
        </View>
      ))}
    </ScrollView>
  );

  return (
    <Pantalla conScroll testID={TESTID.inicioLista}>
      <View style={estilos.contenido}>
        <View style={estilos.busqueda}>
          <TextInput
            accessibilityLabel={t('inicio.buscadorEtiqueta')}
            allowFontScaling
            autoCapitalize={CAPITALIZACION.normal}
            autoCorrect={false}
            onChangeText={(texto) => cambiarFiltros({ q: texto })}
            placeholder={MARCADOR_BUSQUEDA}
            placeholderTextColor={colores.textoSecundario}
            style={estilos.campoBusqueda}
            testID={TESTID.inicioBuscador}
            value={filtros.q}
          />
          <Pressable
            accessibilityLabel={t('inicio.limpiarBusqueda')}
            accessibilityRole={ROLES.boton}
            onPress={() => cambiarFiltros({ q: '' })}
            style={estilos.botonBusqueda}
            testID={TESTID.inicioLimpiarBusqueda}
          >
            <Icono color={colores.textoSecundario} name={ICONOS.buscador} size={22} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={estilos.chips}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={estilos.filtrosAOrilla}
        >
          <Pressable
            accessibilityRole={ROLES.boton}
            accessibilityLabel={t('catalogo.filtros.todos')}
            accessibilityState={{ selected: sinCategoria }}
            onPress={() => cambiarFiltros({ categorias: [] })}
            style={[estilos.chip, sinCategoria ? estilos.chipActivo : null]}
          >
            <Text allowFontScaling style={[estilos.textoChip, sinCategoria ? estilos.textoChipActivo : null]}>
              {t('catalogo.filtros.todos')}
            </Text>
          </Pressable>
          {categorias.map((categoria) => {
            const seleccionado = filtros.categorias.includes(categoria.slug);
            return (
              <Pressable
                accessibilityRole={ROLES.boton}
                accessibilityLabel={categoria.nombre}
                accessibilityState={{ selected: seleccionado }}
                key={categoria.slug}
                onPress={() => alternarCategoria(categoria.slug)}
                style={[estilos.chip, seleccionado ? estilos.chipActivo : null]}
              >
                <Text
                  allowFontScaling
                  numberOfLines={1}
                  style={[estilos.textoChip, seleccionado ? estilos.textoChipActivo : null]}
                >
                  {categoria.nombre}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {conectado === false ? (
          <Banner
            mensaje={mensajeOffline}
            testID={TESTID.inicioBannerOffline}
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

        {cargando && todos.length === 0 ? (
          <Cargando mensaje={t('inicio.cargando')} />
        ) : lugares.length === 0 ? (
          <View style={estilos.vacio}>
            <EstadoVacio
              mensaje={
                hayFiltrosActivos ? t('inicio.sinResultadosDetalle') : t('inicio.vacioDetalle')
              }
              testID={TESTID.inicioVacio}
              titulo={
                hayFiltrosActivos ? t('inicio.sinResultadosTitulo') : t('inicio.vacioTitulo')
              }
            />
            {hayFiltrosActivos ? (
              <Pressable
                accessibilityRole={ROLES.boton}
                accessibilityLabel={t('inicio.limpiarFiltros')}
                onPress={limpiarFiltros}
                style={estilos.limpiarFiltros}
                testID={TESTID.inicioLimpiarFiltros}
              >
                <Text allowFontScaling style={estilos.enlace}>
                  {t('inicio.limpiarFiltros')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={estilos.seccion}>
            <View style={estilos.encabezadoSeccion}>
              <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
                {t('inicio.seccionLugares')}
              </Text>
              <Pressable
                accessibilityRole={ROLES.boton}
                accessibilityLabel={t('inicio.verTodos')}
                onPress={() => router.push('/directorio')}
                style={estilos.botonVerTodos}
              >
                <Text allowFontScaling style={estilos.enlace}>
                  {t('inicio.verTodos')}
                </Text>
              </Pressable>
            </View>
            {carrusel(lugares, 'lugar')}
          </View>
        )}

        <RutasDestacadas />

        {hospedajes.length > 0 ? (
          <View style={estilos.seccion}>
            <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
              {t('inicio.seccionHospedaje')}
            </Text>
            {carrusel(hospedajes, 'hospedaje')}
          </View>
        ) : null}

        {/* Ocupa el hueco de la barra flotante (DESIGN.md §6.10). */}
        <View style={estilos.espaciador} />
      </View>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.sm,
  },
  busqueda: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: -12,
    paddingLeft: espacio.md,
    paddingRight: espacio.sm,
    borderRadius: radio.chip,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  campoBusqueda: {
    flex: 1,
    minHeight: 52,
    paddingVertical: espacio.xs,
    color: colores.textoPrimario,
    ...tipografia.cuerpo,
  },
  botonBusqueda: {
    width: tactil.minimo,
    height: tactil.minimo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: {
    gap: espacio.sm,
    paddingHorizontal: espacio.xs,
    paddingVertical: espacio.xs,
  },
  filtrosAOrilla: {
    marginHorizontal: -espacio.margenLateral,
  },
  chip: {
    minHeight: tactil.minimo,
    justifyContent: 'center',
    paddingHorizontal: espacio.md,
    borderRadius: radio.chip,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  chipActivo: {
    borderColor: colores.verdeAventura,
    backgroundColor: colores.verdeAventura,
  },
  textoChip: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  textoChipActivo: {
    color: colores.textoInverso,
  },
  seccion: {
    gap: espacio.xs,
  },
  encabezadoSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  botonVerTodos: {
    minHeight: tactil.minimo,
    justifyContent: 'center',
    paddingLeft: espacio.sm,
  },
  enlace: {
    ...tipografia.secundario,
    color: colores.verdeAventuraTexto,
  },
  titulo: {
    ...tipografia.subtitulo,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  carrusel: {
    gap: espacio.sm,
    marginHorizontal: -12,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  carta: {
    width: 148,
  },
  carruselHospedaje: {
    gap: espacio.sm,
  },
  cartaHospedaje: {
    width: 166,
  },
  vacio: {
    gap: espacio.md,
    paddingVertical: espacio.lg,
  },
  limpiarFiltros: {
    minHeight: tactil.minimo,
    justifyContent: 'center',
  },
  espaciador: {
    height: espacio.xl * 3,
  },
});
