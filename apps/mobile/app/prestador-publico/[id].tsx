import { Pressable, StyleSheet, Text, View } from 'react-native';

import type {
  ContactoPoi,
  PrestadorDetalle,
  ServicioResumen,
  TipoPrestador,
} from '@trekko/contracts';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { BotonesContacto } from '@/features/catalogo/components/BotonesContacto';
import { enlacesDeContacto } from '@/features/catalogo/services/enlaces';
import { FilaOferta } from '@/features/fichas/components/FilaOferta';
import { usePrestadorPublico } from '@/features/fichas/hooks/usePrestadorPublico';
import {
  ICONOS,
  ORIGEN_CONTACTO_PRESTADOR,
  ROLES,
  RUTAS_FICHA,
  TESTID,
  TIPO_BANNER,
  TONO,
  testIdOfertaPrestador,
  type OfertaLugar,
} from '@/features/fichas/types';
import {
  Banner,
  Cargando,
  EstadoVacio,
  Icono,
  Insignia,
  Pantalla,
  Tarjeta,
} from '@/shared/ui';

function etiquetaTipo(tipo: TipoPrestador): string {
  switch (tipo) {
    case 'empresa':
      return t('prestador.tipos.empresa');
    case 'cooperativa':
      return t('prestador.tipos.cooperativa');
    default:
      return t('prestador.tipos.persona');
  }
}

function textoCampo(etiqueta: string, valor: string): string {
  return `${etiqueta}: ${valor}`;
}

/** `PrestadorDetalle` usa `null`; `ContactoPoi` usa `undefined` opcional. */
function aContacto(prestador: PrestadorDetalle): ContactoPoi {
  const contacto: ContactoPoi = {};
  if (prestador.telefono !== null) {
    contacto.telefono = prestador.telefono;
  }
  if (prestador.whatsapp !== null) {
    contacto.whatsapp = prestador.whatsapp;
  }
  if (prestador.sitioWeb !== null) {
    contacto.sitioWeb = prestador.sitioWeb;
  }
  return contacto;
}

function aOferta(servicio: ServicioResumen): OfertaLugar {
  return {
    id: servicio.id,
    nombre: servicio.nombre,
    tipo: 'servicio',
    clase: servicio.clase,
    modo: null,
    duracionMin: servicio.duracionMin,
    precio: servicio.precio,
    esEjemplo: servicio.esEjemplo,
  };
}

function Contenido({ prestador }: { prestador: PrestadorDetalle }) {
  const router = useRouter();
  const contacto = aContacto(prestador);
  const enlaces = enlacesDeContacto(undefined, contacto);
  const hayContacto = enlaces.whatsapp !== undefined || enlaces.llamada !== undefined;

  return (
    <View style={estilos.contenido}>
      <View style={estilos.cabecera}>
        <View style={estilos.filaInsignias}>
          <Insignia etiqueta={etiquetaTipo(prestador.tipo)} icono={ICONOS.prestador} />
          {prestador.verificado ? (
            <Insignia
              etiqueta={t('prestadorPublico.verificado')}
              icono={ICONOS.verificado}
              tono={TONO.verde}
            />
          ) : (
            <Insignia etiqueta={t('prestadorPublico.sinVerificar')} tono={TONO.neutro} />
          )}
        </View>
        <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.nombre}>
          {prestador.nombre}
        </Text>
        {prestador.estado === 'suspendido' ? (
          <Text allowFontScaling style={estilos.error}>
            {t('prestadorPublico.suspendido')}
          </Text>
        ) : null}
      </View>

      {prestador.descripcion !== null && prestador.descripcion.trim().length > 0 ? (
        <Text allowFontScaling style={estilos.parrafo}>
          {prestador.descripcion}
        </Text>
      ) : null}

      {prestador.idiomas.length > 0 ? (
        <View style={estilos.seccion}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.subtitulo}>
            {t('prestadorPublico.idiomas')}
          </Text>
          <Text allowFontScaling style={estilos.parrafo}>
            {prestador.idiomas.join(', ')}
          </Text>
        </View>
      ) : null}

      {hayContacto ? (
        <View style={estilos.seccion}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.subtitulo}>
            {t('prestadorPublico.contacto')}
          </Text>
          <BotonesContacto contacto={contacto} origen={ORIGEN_CONTACTO_PRESTADOR} />
        </View>
      ) : null}

      {prestador.correoContacto !== null || prestador.sitioWeb !== null || prestador.instagram !== null ? (
        <Tarjeta>
          {prestador.correoContacto !== null ? (
            <Text allowFontScaling style={estilos.parrafo}>
              {textoCampo(t('ficha.correoContacto'), prestador.correoContacto)}
            </Text>
          ) : null}
          {prestador.sitioWeb !== null ? (
            <Text allowFontScaling style={estilos.parrafo}>
              {textoCampo(t('ficha.sitioWeb'), prestador.sitioWeb)}
            </Text>
          ) : null}
          {prestador.instagram !== null ? (
            <Text allowFontScaling style={estilos.parrafo}>
              {textoCampo(t('ficha.instagram'), prestador.instagram)}
            </Text>
          ) : null}
        </Tarjeta>
      ) : null}

      <View style={estilos.seccion}>
        <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.subtitulo}>
          {t('prestadorPublico.servicios')}
        </Text>
        {prestador.servicios.length === 0 ? (
          <Text allowFontScaling style={estilos.parrafo}>
            {t('prestadorPublico.sinServicios')}
          </Text>
        ) : (
          prestador.servicios.map((servicio) => (
            <FilaOferta
              key={servicio.id}
              oferta={aOferta(servicio)}
              onPress={() => router.push(RUTAS_FICHA.detalle(servicio.id))}
              testID={testIdOfertaPrestador(servicio.id)}
            />
          ))
        )}
      </View>
    </View>
  );
}

/** Perfil público de un prestador verificado o no (E-56). */
export default function PantallaPrestadorPublico() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { conectado } = useConectividad();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const prestadorId = id ?? '';
  const { prestador, cargando, error, sinRed, recargar } =
    usePrestadorPublico(prestadorId);

  return (
    <Pantalla conScroll testID={TESTID.prestadorPublico}>
      <Pressable
        accessibilityLabel={t('prestadorPublico.volver')}
        accessibilityRole={ROLES.boton}
        onPress={() => router.back()}
        style={estilos.volver}
      >
        <Icono color={colores.textoPrimario} name={ICONOS.volver} size={20} />
        <Text allowFontScaling style={estilos.volverTexto}>
          {t('prestadorPublico.volver')}
        </Text>
      </Pressable>

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      {sinRed && prestador !== null ? (
        <Banner
          mensaje={t('comun.sinConexionDetalle')}
          tipo={TIPO_BANNER.aviso}
          titulo={t('comun.sinConexion')}
        />
      ) : null}

      {cargando && prestador === null ? (
        <Cargando testID={TESTID.prestadorPublicoCargando} />
      ) : prestador === null ? (
        <EstadoVacio
          mensaje={t('prestadorPublico.noEncontradoDetalle')}
          testID={TESTID.prestadorPublicoVacio}
          titulo={t('prestadorPublico.noEncontrado')}
        />
      ) : (
        <Contenido prestador={prestador} />
      )}

      {conectado === false ? (
        <Banner
          mensaje={t('ficha.sinConexionSeccion')}
          tipo={TIPO_BANNER.aviso}
          titulo={t('comun.sinConexion')}
        />
      ) : null}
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
  filaInsignias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.xs,
  },
  nombre: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  seccion: {
    gap: espacio.xs,
  },
  subtitulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  parrafo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
  volver: {
    minHeight: tactil.minimo,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: espacio.xs,
    paddingVertical: espacio.xs,
    paddingHorizontal: espacio.sm,
    borderRadius: radio.chip,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  volverTexto: {
    ...tipografia.secundario,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
});
