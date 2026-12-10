import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';
import {
  etiquetaSync,
  textoCreado,
  textoMotivo,
  textoResumenItinerario,
  tituloItinerario,
} from '@/features/itinerarios/formato';
import { useItinerarios } from '@/features/itinerarios/hooks/useItinerarios';
import { TONO_SIN_FOTO_VERDE } from '@/features/catalogo/types';
import {
  ICONOS,
  ROLES,
  TESTID,
  testIdEliminar,
  TIPO_BANNER,
  VARIANTE,
  type ItinerarioVista,
} from '@/features/itinerarios/types';
import { Banner, Boton, Cargando, Icono, Insignia, Pantalla, SinFoto } from '@/shared/ui';

function EstadoSync({ itinerario }: { itinerario: ItinerarioVista }) {
  if (itinerario.estadoSync === 'ok') {
    return null;
  }
  const icono =
    itinerario.estadoSync === 'pendiente' ? ICONOS.pendiente : ICONOS.rechazada;
  const color =
    itinerario.estadoSync === 'pendiente'
      ? colores.avisoTexto
      : colores.errorTexto;
  const fondo =
    itinerario.estadoSync === 'pendiente'
      ? colores.avisoFondo
      : colores.errorFondo;

  return (
    <View style={[estilos.estado, { backgroundColor: fondo }]}>
      <Icono color={color} name={icono} size={16} />
      <Text allowFontScaling style={[estilos.estadoTexto, { color }]} testID={TESTID.sincronizacion}>
        {etiquetaSync(itinerario.estadoSync)}
      </Text>
    </View>
  );
}

/** Texto «N paradas» del itinerario. */
function textoParadas(itinerario: ItinerarioVista): string {
  return `${contarParadas(itinerario)} ${t('itinerarios.lista.paradas')}`;
}

/** Número de paradas del itinerario, sumando todos sus días. */
function contarParadas(itinerario: ItinerarioVista): number {
  return itinerario.propuesta.dias.reduce((suma, dia) => suma + dia.paradas.length, 0);
}

/**
 * Pestaña Itinerario (UI-01): lista de itinerarios guardados con estado de
 * sincronización. Sin itinerarios muestra el estado vacío con el CTA del diseño.
 */
export default function PantallaItinerarios() {
  const router = useRouter();
  const parametros = useLocalSearchParams<{ guardado?: string | string[] }>();
  const guardado = Array.isArray(parametros.guardado)
    ? parametros.guardado[0]
    : parametros.guardado;
  const [avisoGuardado, setAvisoGuardado] = useState(guardado === '1');
  const { conectado } = useConectividad();
  const { itinerarios, cargando, error, eliminandoId, eliminar, recargar } =
    useItinerarios({ conectado });

  // El aviso llega como parámetro de `/itinerario?guardado=1` desde la
  // creación (UI-01-17). Se limpia de la URL en cuanto se muestra para que
  // volver a la pestaña no lo repita.
  useEffect(() => {
    if (guardado !== '1') {
      return undefined;
    }
    // Se difiere un tick (misma pauta que FRONT-04) para no encadenar
    // renders dentro del efecto; el parámetro se limpia de la URL.
    const tarea = setTimeout(() => {
      setAvisoGuardado(true);
      router.setParams({ guardado: '' });
    }, 0);
    return () => clearTimeout(tarea);
  }, [guardado, router]);

  const botonCrear = (variante: typeof VARIANTE.primario | typeof VARIANTE.secundario, etiqueta: string) => (
    <Boton
      etiqueta={etiqueta}
      onPress={() => router.push('/itinerario/nuevo')}
      testID={TESTID.crear}
      variante={variante}
    />
  );

  return (
    <Pantalla conScroll testID={TESTID.lista} titulo={t('pestanas.itinerario')}>
      <Text allowFontScaling style={estilos.subtitulo}>
        {t('itinerarios.subtitulo')}
      </Text>

      {avisoGuardado ? (
        <Banner
          etiquetaCerrar={t('comun.cerrar')}
          mensaje={t('itinerarios.yaEstaEnLista')}
          onCerrar={() => setAvisoGuardado(false)}
          testID={TESTID.listaGuardado}
          tipo={TIPO_BANNER.aviso}
          titulo={t('itinerarios.itinerarioGuardado')}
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

      {cargando ? <Cargando mensaje={t('itinerarios.lista.cargando')} /> : null}

      {!cargando && itinerarios.length === 0 ? (
        <View style={estilos.vacio} testID={TESTID.listaVacia}>
          <View style={estilos.vacioIcono}>
            <Icono color={colores.verdeAventuraTexto} name={ICONOS.lista} size={36} />
          </View>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.vacioTitulo}>
            {t('itinerarios.lista.vacioTitulo')}
          </Text>
          <Text allowFontScaling style={estilos.vacioDetalle}>
            {t('itinerarios.lista.vacioDetalle')}
          </Text>
          {botonCrear(VARIANTE.primario, t('itinerarios.lista.crearPrimero'))}
        </View>
      ) : null}

      {itinerarios.length > 0 ? (
        <View style={estilos.encabezadoLista}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.tituloLista}>
            {t('itinerarios.misItinerarios')}
          </Text>
          <Insignia etiqueta={String(itinerarios.length)} />
        </View>
      ) : null}

      {itinerarios.map((itinerario) => {
        const titulo = tituloItinerario(itinerario);
        const etiqueta = `${titulo}, ${textoResumenItinerario(itinerario)}`;
        return (
          <View key={itinerario.id} style={estilos.tarjeta}>
            <SinFoto alto={120} etiqueta={titulo} icono={ICONOS.ruta} tono={TONO_SIN_FOTO_VERDE} />
            <Pressable
              accessibilityHint={t('itinerarios.lista.verDetalle')}
              accessibilityLabel={etiqueta}
              accessibilityRole={ROLES.boton}
              onPress={() => router.push(`/itinerario/${itinerario.id}`)}
              style={({ pressed }) => [estilos.contenido, pressed ? estilos.presionado : null]}
            >
              <Text allowFontScaling style={estilos.eyebrow}>
                {textoCreado(itinerario.creadoEn)}
              </Text>
              <Text allowFontScaling style={estilos.tituloTarjeta}>
                {titulo}
              </Text>
              <Text allowFontScaling style={estilos.meta}>
                {textoParadas(itinerario)}
              </Text>
              <EstadoSync itinerario={itinerario} />
              {itinerario.motivoRechazo !== null ? (
                <Text allowFontScaling style={estilos.motivo}>
                  {textoMotivo(itinerario.motivoRechazo)}
                </Text>
              ) : null}
            </Pressable>

            <Boton
              etiqueta={t('itinerarios.verItinerario')}
              onPress={() => router.push(`/itinerario/${itinerario.id}`)}
            />
            <Boton
              cargando={eliminandoId === itinerario.id}
              deshabilitado={eliminandoId !== null && eliminandoId !== itinerario.id}
              etiqueta={t('itinerarios.lista.eliminar')}
              onPress={() => void eliminar(itinerario.id)}
              testID={testIdEliminar(itinerario.id)}
              variante={VARIANTE.texto}
            />
          </View>
        );
      })}

      {itinerarios.length > 0
        ? botonCrear(VARIANTE.secundario, t('itinerarios.agregar'))
        : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subtitulo: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  vacio: {
    alignItems: 'center',
    gap: espacio.md,
    padding: espacio.lg,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  vacioIcono: {
    width: 88,
    height: 88,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
  },
  vacioTitulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
    textAlign: 'center',
  },
  vacioDetalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
  encabezadoLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tituloLista: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  tarjeta: {
    gap: espacio.sm,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  contenido: {
    gap: espacio.xs,
  },
  presionado: {
    opacity: 0.85,
  },
  /** Micro-etiqueta con la fecha de creación (DESIGN.md §3). */
  eyebrow: {
    ...tipografia.etiqueta,
    color: colores.verdeAventuraTexto,
  },
  tituloTarjeta: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  meta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: espacio.xs,
    borderRadius: radio.chip,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.xs,
  },
  estadoTexto: {
    ...tipografia.secundario,
    fontWeight: '700',
  },
  motivo: {
    ...tipografia.pie,
    color: colores.errorTexto,
  },
});
