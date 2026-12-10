import type { PropsWithChildren } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { DuracionObservada, PrestadorDetalle, Tarifa } from '@trekko/contracts';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { useConectividad } from '@/core/conectividad/use-conectividad';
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
import { enlacesDeContacto } from '@/features/catalogo/services/enlaces';
import { TONO_SIN_FOTO } from '@/features/catalogo/types';
import { BotonFavorito } from '@/features/fichas/components/BotonFavorito';
import { FilaOferta } from '@/features/fichas/components/FilaOferta';
import { ListaResenas } from '@/features/fichas/components/ListaResenas';
import { ListaTarifas } from '@/features/fichas/components/ListaTarifas';
import {
  etiquetaClaseServicio,
  etiquetaEstadoFicha,
  etiquetaModalidad,
  etiquetaTipoFicha,
  formatearPrecio,
  fuentesDuracionObservada,
  textoCoordenadas,
  textoRangoDuracion,
} from '@/features/fichas/formato';
import { useFavorito } from '@/features/fichas/hooks/useFavorito';
import { useFicha } from '@/features/fichas/hooks/useFicha';
import { useOfertasLugar } from '@/features/fichas/hooks/useOfertasLugar';
import { useResenas } from '@/features/fichas/hooks/useResenas';
import {
  ICONOS,
  REDIMENSION,
  ROLES,
  RUTAS_FICHA,
  TESTID,
  TIPO_BANNER,
  TONO,
  VARIANTE,
  testIdOferta,
  type FichaVista,
} from '@/features/fichas/types';
import {
  Banner,
  Boton,
  Cargando,
  EstadoVacio,
  Icono,
  Insignia,
  Pantalla,
  SinFoto,
} from '@/shared/ui';

function Seccion({ titulo, children }: PropsWithChildren<{ titulo: string }>) {
  return (
    <View style={estilos.seccion}>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.tituloSeccion}>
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

function filasContacto(ficha: FichaVista): { etiqueta: string; valor: string }[] {
  const filas: { etiqueta: string; valor: string }[] = [];
  if (ficha.contacto.correoContacto !== undefined) {
    filas.push({
      etiqueta: t('ficha.correoContacto'),
      valor: ficha.contacto.correoContacto,
    });
  }
  if (ficha.contacto.sitioWeb !== undefined) {
    filas.push({ etiqueta: t('ficha.sitioWeb'), valor: ficha.contacto.sitioWeb });
  }
  if (ficha.contacto.instagram !== undefined) {
    filas.push({ etiqueta: t('ficha.instagram'), valor: ficha.contacto.instagram });
  }
  return filas;
}

type PropsContenido = {
  ficha: FichaVista;
  tarifas: Tarifa[];
  duracion: DuracionObservada | null;
  prestador: PrestadorDetalle | null;
  alVolver: () => void;
};

function ContenidoFicha({ ficha, tarifas, duracion, prestador, alVolver }: PropsContenido) {
  const router = useRouter();
  const { conectado } = useConectividad();
  const favorito = useFavorito(ficha.id);
  const resenas = useResenas(ficha.id);
  const lugarId = ficha.tipo === 'lugar' ? ficha.id : '';
  const ofertas = useOfertasLugar(lugarId);

  useAnuncioAccesible(favorito.error);

  const fotos = ficha.media.filter((foto) => /^https?:\/\//.test(foto));
  const restoFotos = fotos.slice(1);
  const etiquetaFoto = `${t('catalogo.fotoDe')} ${ficha.nombre}`;
  const enlaces = enlacesDeContacto(undefined, ficha.contacto);
  const contactoFilas = filasContacto(ficha);
  const fuentes = duracion === null ? [] : fuentesDuracionObservada(duracion);
  const hayContacto =
    enlaces.whatsapp !== undefined ||
    enlaces.llamada !== undefined ||
    contactoFilas.length > 0;

  return (
    <View style={estilos.contenido}>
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
            etiqueta={etiquetaTipoFicha(ficha.tipo)}
            icono={ICONOS.servicio}
            redondeado={radio.imagen}
            tono={TONO_SIN_FOTO}
          />
        )}
        <Pressable
          accessibilityLabel={t('ficha.volver')}
          accessibilityRole={ROLES.boton}
          onPress={alVolver}
          style={({ pressed }) => [estilos.volver, pressed ? estilos.presionado : null]}
          testID={TESTID.detalleVolver}
        >
          <Icono color={colores.textoPrimario} name={ICONOS.volver} size={20} />
        </Pressable>
      </View>

      <View style={estilos.cabecera}>
        <View style={estilos.filaInsignias}>
          <Insignia etiqueta={etiquetaTipoFicha(ficha.tipo)} icono={ICONOS.servicio} />
          {ficha.esEjemplo ? (
            <Insignia
              etiqueta={t('ficha.ejemplo')}
              icono={ICONOS.ejemplo}
              testID={TESTID.detalleEjemplo}
              tono={TONO.aviso}
            />
          ) : null}
          <Insignia etiqueta={etiquetaEstadoFicha(ficha.estado)} tono={TONO.neutro} />
        </View>
        <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.nombre}>
          {ficha.nombre}
        </Text>
        {prestador !== null ? (
          <Text allowFontScaling style={estilos.meta}>
            {prestador.nombre}
            {prestador.verificado ? ` · ${t('prestadorPublico.verificado')}` : ''}
          </Text>
        ) : null}
        {ficha.clase !== null ? (
          <Text allowFontScaling style={estilos.meta}>
            {etiquetaClaseServicio(ficha.clase)}
            {ficha.modalidad !== null ? ` · ${etiquetaModalidad(ficha.modalidad)}` : ''}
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

      <Seccion titulo={t('ficha.secciones.descripcion')}>
        <Text allowFontScaling style={estilos.parrafo}>
          {ficha.descripcion !== null && ficha.descripcion.trim().length > 0
            ? ficha.descripcion
            : t('ficha.sinDescripcion')}
        </Text>
      </Seccion>

      <Seccion titulo={t('ficha.secciones.ubicacion')}>
        {ficha.puntoEncuentro !== null ? (
          <FilaDato
            etiqueta={t('ficha.puntoEncuentro')}
            valor={textoCoordenadas(ficha.puntoEncuentro)}
          />
        ) : ficha.areaCobertura !== null ? (
          <Text allowFontScaling style={estilos.parrafo}>
            {t('ficha.areaCobertura')}
          </Text>
        ) : ficha.lugarId !== null ? (
          <Text allowFontScaling style={estilos.parrafo}>
            {t('ficha.enLugar')}
          </Text>
        ) : (
          <Text allowFontScaling style={estilos.parrafo}>
            {t('ficha.sinUbicacion')}
          </Text>
        )}
        {ficha.lugarId !== null && ficha.tipo !== 'lugar' ? (
          <Boton
            etiqueta={t('ficha.verFicha')}
            onPress={() => router.push(RUTAS_FICHA.poi(ficha.lugarId ?? ''))}
            testID={TESTID.detalleLugar}
            variante={VARIANTE.secundario}
          />
        ) : null}
      </Seccion>

      <Seccion titulo={t('ficha.secciones.duracion')}>
        <FilaDato
          etiqueta={t('ficha.duracionDeclarada')}
          valor={textoRangoDuracion(ficha.duracionMin, ficha.duracionMax)}
        />
        {ficha.capacidad !== null ? (
          <FilaDato etiqueta={t('ficha.capacidad')} valor={String(ficha.capacidad)} />
        ) : null}
        {ficha.idiomas.length > 0 ? (
          <FilaDato etiqueta={t('ficha.idiomas')} valor={ficha.idiomas.join(', ')} />
        ) : null}
        {ficha.incluye.length > 0 ? (
          <FilaDato etiqueta={t('ficha.incluye')} valor={ficha.incluye.join(', ')} />
        ) : null}
        {ficha.requiereReserva ? (
          <Text allowFontScaling style={estilos.parrafo}>
            {t('ficha.requiereReserva')}
          </Text>
        ) : null}
        {ficha.precio !== null && ficha.precio > 0 ? (
          <Text allowFontScaling style={estilos.precio}>
            {formatearPrecio(ficha.precio)}
          </Text>
        ) : null}
      </Seccion>

      <Seccion titulo={t('ficha.secciones.tarifas')}>
        <ListaTarifas tarifas={tarifas} />
      </Seccion>

      {duracion !== null && fuentes.length > 0 ? (
        <Seccion titulo={t('ficha.secciones.duracionObservada')}>
          {fuentes.map((fuente) => (
            <View key={fuente.fuente} style={estilos.fuenteDuracion}>
              <Text allowFontScaling style={estilos.etiquetaDato}>
                {fuente.fuente}
              </Text>
              <Text allowFontScaling style={estilos.valorDato}>
                {fuente.texto}
              </Text>
            </View>
          ))}
        </Seccion>
      ) : null}

      {ficha.puntoSeguro ? (
        <View style={estilos.filaIcono}>
          <Icono color={colores.verdeAventuraTexto} name={ICONOS.verificado} size={18} />
          <Text allowFontScaling style={estilos.parrafo}>
            {t('catalogo.puntoSeguro')}
          </Text>
        </View>
      ) : null}

      {hayContacto ? (
        <Seccion titulo={t('ficha.secciones.contacto')}>
          <BotonesContacto contacto={ficha.contacto} origen={ficha.contactoOrigen} />
          {contactoFilas.map((fila) => (
            <FilaDato key={fila.etiqueta} etiqueta={fila.etiqueta} valor={fila.valor} />
          ))}
        </Seccion>
      ) : null}

      {ficha.tipo === 'lugar' ? (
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
            <View testID={TESTID.ofertas}>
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
      ) : null}

      <Seccion titulo={t('ficha.secciones.resenas')}>
        <ListaResenas
          cargando={resenas.cargando}
          error={resenas.error}
          resenas={resenas.resenas}
          sinRed={resenas.sinRed}
        />
      </Seccion>

      {ficha.prestadorId !== null ? (
        <Seccion titulo={t('ficha.secciones.prestador')}>
          {prestador !== null ? (
            <Text allowFontScaling style={estilos.parrafo}>
              {prestador.nombre}
            </Text>
          ) : null}
          {prestador !== null && prestador.verificado ? (
            <View style={estilos.filaIcono}>
              <Icono color={colores.verdeAventuraTexto} name={ICONOS.verificado} size={18} />
              <Text allowFontScaling style={estilos.parrafo}>
                {t('prestadorPublico.verificado')}
              </Text>
            </View>
          ) : null}
          <Boton
            etiqueta={t('ficha.verPrestador')}
            onPress={() => router.push(RUTAS_FICHA.prestador(ficha.prestadorId ?? ''))}
            testID={TESTID.detallePrestador}
            variante={VARIANTE.secundario}
          />
        </Seccion>
      ) : null}

      {favorito.error !== null ? (
        <Text allowFontScaling style={estilos.error}>
          {favorito.error}
        </Text>
      ) : null}

      {conectado === false ? (
        <Banner
          mensaje={t('ficha.sinConexionSeccion')}
          tipo={TIPO_BANNER.aviso}
          titulo={t('comun.sinConexion')}
        />
      ) : null}

      <View style={estilos.pie}>
        <BotonFavorito
          activo={favorito.esFavorito}
          cargando={favorito.cargando || favorito.guardando}
          deshabilitado={!favorito.disponible}
          onPress={() => void favorito.alternar()}
          testID={TESTID.favorito}
        />
        <View style={estilos.pieBoton}>
          <Boton
            etiqueta={t('ficha.yaEstuve')}
            onPress={() => router.push(RUTAS_FICHA.experiencia(ficha.id))}
            testID={TESTID.yaEstuve}
          />
        </View>
      </View>
    </View>
  );
}

/** Detalle público de un servicio, actividad, evento o lugar (Ola 2). */
export default function PantallaFicha() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const fichaId = id ?? '';
  const { ficha, tarifas, duracion, prestador, cargando, error, sinRed, recargar } =
    useFicha(fichaId);

  const tituloVacio = sinRed ? t('comun.sinConexion') : t('ficha.noEncontrada');
  const mensajeVacio = sinRed
    ? t('comun.sinConexionDetalle')
    : t('ficha.noEncontradaDetalle');

  return (
    <Pantalla conScroll testID={TESTID.detalle}>
      {ficha === null ? (
        <Boton
          etiqueta={t('ficha.volver')}
          onPress={() => router.back()}
          testID={TESTID.detalleVolver}
          variante={VARIANTE.texto}
        />
      ) : null}

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          testID={TESTID.detalleError}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      {cargando && ficha === null ? (
        <Cargando testID={TESTID.detalleCargando} />
      ) : ficha === null ? (
        <EstadoVacio mensaje={mensajeVacio} testID={TESTID.detalleVacia} titulo={tituloVacio} />
      ) : (
        <ContenidoFicha
          alVolver={() => router.back()}
          duracion={duracion}
          ficha={ficha}
          prestador={prestador}
          tarifas={tarifas}
        />
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.lg,
  },
  hero: {
    position: 'relative',
  },
  heroImagen: {
    width: '100%',
    height: 220,
    borderRadius: radio.imagen,
    backgroundColor: colores.borde,
  },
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
  cabecera: {
    gap: espacio.xs,
  },
  filaInsignias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.xs,
  },
  nombre: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  meta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  seccion: {
    gap: espacio.xs,
  },
  tituloSeccion: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  parrafo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  precio: {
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
  filaDato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacio.md,
  },
  fuenteDuracion: {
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
    flexShrink: 1,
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
  pie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
  },
  pieBoton: {
    flex: 1,
  },
});
