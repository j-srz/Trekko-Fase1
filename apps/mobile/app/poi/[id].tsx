import { useState, type PropsWithChildren } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { t } from '@/core/i18n/es';
import {
  colores,
  elevacion,
  espacio,
  radio,
  tactil,
  tipografia,
} from '@/core/theme/tokens';
import { BotonesContacto } from '@/features/catalogo/components/BotonesContacto';
import { EstadoAbierto } from '@/features/catalogo/components/EstadoAbierto';
import { BotonFavorito } from '@/features/fichas/components/BotonFavorito';
import { FilaOferta } from '@/features/fichas/components/FilaOferta';
import { ListaResenas } from '@/features/fichas/components/ListaResenas';
import { useFavorito } from '@/features/fichas/hooks/useFavorito';
import { useOfertasLugar } from '@/features/fichas/hooks/useOfertasLugar';
import { useResenas } from '@/features/fichas/hooks/useResenas';
import { RUTAS_FICHA, TESTID as TESTID_FICHA, testIdOferta } from '@/features/fichas/types';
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
  TONO_SIN_FOTO,
  VARIANTE,
  iconoDeCategoria,
  type PoiVista,
} from '@/features/catalogo/types';
import { Banner, Boton, Cargando, EstadoVacio, Icono, Insignia, Pantalla, SinFoto } from '@/shared/ui';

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

/** Botón "volver" circular sobre el héroe (DESIGN.md §6.2, patrón Stitch). */
function BotonVolver({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={t('catalogo.volver')}
      accessibilityRole={ROLES.boton}
      onPress={onPress}
      style={({ pressed }) => [estilos.volver, pressed ? estilos.presionado : null]}
      testID={TESTID.fichaVolver}
    >
      <Icono color={colores.textoPrimario} name={ICONOS.volver} size={20} />
    </Pressable>
  );
}

function ContenidoFicha({ poi, alVolver }: { poi: PoiVista; alVolver: () => void }) {
  const router = useRouter();
  const [errorMapa, setErrorMapa] = useState<string | null>(null);
  const favorito = useFavorito(poi.id);
  const resenas = useResenas(poi.id);
  const ofertas = useOfertasLugar(poi.id);
  const estado = estadoDeHorario(poi.horario);
  const horario = poi.horario;
  const fotos = poi.fotos.filter((foto) => /^https?:\/\//.test(foto));
  const restoFotos = fotos.slice(1);
  const excepciones = excepcionesDe(horario);
  const etiquetaFoto = `${t('catalogo.fotoDe')} ${poi.nombre}`;
  // El API devuelve `''` cuando el dato no existe; se trata como ausente.
  const descripcion = poi.descripcion?.trim() ?? '';
  const direccion = poi.direccion?.trim() ?? '';

  useAnuncioAccesible(errorMapa);
  useAnuncioAccesible(favorito.error);

  const abrirMapa = async () => {
    const abierto = await abrirEnlace(enlaceMapa(poi.ubicacion));
    setErrorMapa(abierto ? null : t('catalogo.errorAlAbrirEnlace'));
  };

  return (
    <View style={estilos.contenido} testID={TESTID.ficha}>
      {/* Héroe contenido (no full-bleed, DESIGN.md §6.2): foto principal o
          placeholder elegante con icono y etiqueta de la categoría (§6.7). */}
      <View style={estilos.hero}>
        {fotos.length > 0 ? (
          <Image
            accessibilityLabel={etiquetaFoto}
            resizeMode={REDIMENSION.cover}
            source={{ uri: fotos[0] }}
            style={estilos.heroImagen}
          />
        ) : (
          <SinFoto
            etiqueta={poi.categoria.nombre}
            icono={iconoDeCategoria(poi.categoria.slug)}
            redondeado={radio.imagen}
          />
        )}
        <BotonVolver onPress={alVolver} />
        {poi.destacado ? (
          <View style={estilos.destacadoHero}>
            <Icono color={colores.terracotaTexto} name={ICONOS.destacado} size={14} />
            <Text allowFontScaling style={estilos.destacadoTexto}>
              {t('catalogo.destacado')}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={estilos.cabecera}>
        <Insignia etiqueta={poi.categoria.nombre} icono={iconoDeCategoria(poi.categoria.slug)} />
        {poi.esEjemplo ? (
          <Insignia etiqueta={t('catalogo.datosEjemplo')} icono={ICONOS.ejemplo} />
        ) : null}
        <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.nombre}>
          {poi.nombre}
        </Text>
        {direccion.length > 0 ? (
          <View style={estilos.ubicacion}>
            <Icono color={colores.textoSecundario} name={ICONOS.ubicacion} size={16} />
            <Text allowFontScaling style={estilos.ubicacionTexto}>
              {direccion}
            </Text>
          </View>
        ) : null}
        <EstadoAbierto estado={estado} />
        <Text allowFontScaling style={estilos.resenas}>
          {textoResenas(poi.puntuacionVisible, poi.numResenas)}
        </Text>
        <View style={estilos.filaFavorito}>
          <BotonFavorito
            activo={favorito.esFavorito}
            cargando={favorito.cargando || favorito.guardando}
            deshabilitado={!favorito.disponible}
            onPress={() => void favorito.alternar()}
            testID={TESTID_FICHA.favorito}
          />
          <Text allowFontScaling style={estilos.favoritoTexto}>
            {t('ficha.favAyuda')}
          </Text>
        </View>
        {favorito.error !== null ? (
          <Text allowFontScaling style={estilos.error}>
            {favorito.error}
          </Text>
        ) : null}
      </View>

      {restoFotos.length > 0 ? (
        <Seccion titulo={t('catalogo.fotos')}>
          <ScrollView
            contentContainerStyle={estilos.fotos}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {restoFotos.map((foto, indice) => (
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

      <Seccion titulo={t('ficha.secciones.ofertas')}>
        {ofertas.cargando ? (
          <Text allowFontScaling style={estilos.parrafo}>
            {t('ficha.cargandoOfertas')}
          </Text>
        ) : ofertas.ofertas.length === 0 ? (
          <Text allowFontScaling style={estilos.parrafo}>
            {ofertas.sinRed ? t('ficha.sinConexionSeccion') : t('ficha.sinOfertas')}
          </Text>
        ) : (
          <View testID={TESTID_FICHA.ofertas}>
            {ofertas.ofertas.map((oferta) => (
              <FilaOferta
                key={oferta.id}
                oferta={oferta}
                onPress={() => router.push(RUTAS_FICHA.detalle(oferta.id))}
                testID={testIdOferta(oferta.id)}
              />
            ))}
          </View>
        )}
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
        <Text allowFontScaling style={estilos.costo}>
          {formatearCosto(poi.costoPromedio)}
        </Text>
      </Seccion>

      <Seccion titulo={t('ficha.secciones.resenas')}>
        <ListaResenas
          cargando={resenas.cargando}
          error={resenas.error}
          resenas={resenas.resenas}
          sinRed={resenas.sinRed}
        />
      </Seccion>

      {/* La dirección con datos ya aparece bajo el título (UI-01). */}
      {direccion.length === 0 ? (
        <Seccion titulo={t('catalogo.direccion')}>
          <Text allowFontScaling style={estilos.parrafo}>
            {t('catalogo.sinDireccion')}
          </Text>
        </Seccion>
      ) : null}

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

      {/* El contrato de E-09/E-10 todavía no expone el autor del lugar; no se
          inventa un «Agregado por». */}

      {/* Tarjeta de ubicación (UI-01). La vista previa del mapa es decorativa:
          un mapa estático de la ficha queda pendiente. */}
      <Pressable
        accessibilityHint={t('catalogo.comoLlegar')}
        accessibilityLabel={t('catalogo.ubicacionMapa')}
        accessibilityRole={ROLES.boton}
        onPress={() => void abrirMapa()}
        style={({ pressed }) => [estilos.mapaTarjeta, pressed ? estilos.presionado : null]}
        testID={TESTID.fichaComoLlegar}
      >
        {/* La vista previa es decorativa: un mapa estático requiere tiles o un
            snapshot. «Cómo llegar» abre el mapa real del dispositivo. */}
        <SinFoto
          alto={120}
          etiqueta={t('catalogo.mapaVistaPrevia')}
          icono={ICONOS.mapa}
          redondeado={radio.tarjeta}
          tono={TONO_SIN_FOTO}
        />
        <View style={estilos.mapaTexto}>
          <Text allowFontScaling style={estilos.seccionMapa}>
            {t('catalogo.ubicacionMapa')}
          </Text>
          <Text allowFontScaling style={estilos.ubicacionTexto}>
            {t('catalogo.comoLlegar')}
          </Text>
        </View>
        <Icono color={colores.textoPrimario} name={ICONOS.siguiente} size={20} />
      </Pressable>

      {errorMapa !== null ? (
        <Text allowFontScaling style={estilos.error} testID={TESTID.fichaErrorEnlace}>
          {errorMapa}
        </Text>
      ) : null}
    </View>
  );
}

/** Ficha de POI con héroe, horario, costo, ubicación y contacto directo. */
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

  // Barra de acción fija (DESIGN.md §6.9): guardar y contacto directo (UI-01).
  const pie =
    poi === null ? undefined : (
      <View style={estilos.pie}>
        <Boton
          etiqueta={t('ficha.yaEstuve')}
          onPress={() => router.push(RUTAS_FICHA.experiencia(poi.id))}
          testID={TESTID_FICHA.yaEstuve}
        />
        <BotonesContacto
          contacto={poi.contacto}
          enlaces={poi.enlaces}
          origen={poi.contactoOrigen}
        />
      </View>
    );

  return (
    <Pantalla conScroll pie={pie}>
      {poi === null ? (
        // Sin héroe que lo contenga, el "volver" se queda como botón de texto.
        <Boton
          etiqueta={t('catalogo.volver')}
          onPress={() => router.back()}
          testID={TESTID.fichaVolver}
          variante={VARIANTE.texto}
        />
      ) : null}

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
        <ContenidoFicha alVolver={() => router.back()} poi={poi} />
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.lg,
  },
  /** Héroe contenido con esquinas redondeadas (DESIGN.md §6.2). */
  hero: {
    position: 'relative',
  },
  heroImagen: {
    width: '100%',
    height: 220,
    borderRadius: radio.imagen,
    backgroundColor: colores.borde,
  },
  /** Botón "volver" circular flotando sobre el héroe. */
  volver: {
    position: 'absolute',
    top: espacio.md,
    left: espacio.md,
    width: tactil.minimo,
    height: tactil.minimo,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  presionado: {
    opacity: 0.85,
  },
  destacadoHero: {
    position: 'absolute',
    top: espacio.md,
    right: espacio.md,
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
  cabecera: {
    gap: espacio.xs,
  },
  nombre: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  ubicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  ubicacionTexto: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
    flexShrink: 1,
  },
  seccionMapa: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  /** Tarjeta de ubicación: vista previa, dirección y acción «Cómo llegar». */
  mapaTarjeta: {
    gap: espacio.sm,
    padding: espacio.sm,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  mapaTexto: {
    flex: 1,
    gap: espacio.xs,
  },
  pie: {
    gap: espacio.sm,
  },
  resenas: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  filaFavorito: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    paddingTop: espacio.xs,
  },
  favoritoTexto: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
    flexShrink: 1,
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
  /** Precio destacado en verde (DESIGN.md §6.9). */
  costo: {
    ...tipografia.subtitulo,
    fontWeight: '700',
    color: colores.verdeAventuraTexto,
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
