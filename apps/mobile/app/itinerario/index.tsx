import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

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
import {
  ICONOS,
  ROLES,
  TESTID,
  testIdEliminar,
  TIPO_BANNER,
  VARIANTE,
  type ItinerarioVista,
} from '@/features/itinerarios/types';
import { Banner, Boton, Cargando, EstadoVacio, Icono, Pantalla } from '@/shared/ui';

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

/** Lista local de itinerarios con estado de sincronización (FRONT-06 tarea 5). */
export default function PantallaItinerarios() {
  const router = useRouter();
  const { conectado } = useConectividad();
  const { itinerarios, cargando, error, eliminandoId, eliminar, recargar } =
    useItinerarios({ conectado });

  return (
    <Pantalla conScroll testID={TESTID.lista} titulo={t('itinerarios.misItinerarios')}>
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

      <Boton
        etiqueta={t('itinerarios.crear')}
        onPress={() => router.push('/itinerario/nuevo')}
        testID={TESTID.crear}
        variante={VARIANTE.primario}
      />

      {cargando ? <Cargando mensaje={t('itinerarios.lista.cargando')} /> : null}

      {!cargando && itinerarios.length === 0 ? (
        <EstadoVacio
          mensaje={t('itinerarios.lista.vacioDetalle')}
          testID={TESTID.listaVacia}
          titulo={t('itinerarios.lista.vacioTitulo')}
        />
      ) : null}

      {itinerarios.map((itinerario) => {
        const titulo = tituloItinerario(itinerario);
        const etiqueta = `${titulo}, ${textoResumenItinerario(itinerario)}`;
        return (
          <View key={itinerario.id} style={estilos.tarjeta}>
            <Pressable
              accessibilityHint={t('itinerarios.lista.verDetalle')}
              accessibilityLabel={etiqueta}
              accessibilityRole={ROLES.boton}
              onPress={() => router.push(`/itinerario/${itinerario.id}`)}
              style={({ pressed }) => [estilos.contenido, pressed ? estilos.presionado : null]}
            >
              <Text allowFontScaling style={estilos.tituloTarjeta}>
                {titulo}
              </Text>
              <Text allowFontScaling style={estilos.meta}>
                {textoResumenItinerario(itinerario)}
              </Text>
              <Text allowFontScaling style={estilos.meta}>
                {textoCreado(itinerario.creadoEn)}
              </Text>
              <EstadoSync itinerario={itinerario} />
              {itinerario.motivoRechazo !== null ? (
                <Text allowFontScaling style={estilos.motivo}>
                  {textoMotivo(itinerario.motivoRechazo)}
                </Text>
              ) : null}
            </Pressable>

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
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espacio.xs,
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
