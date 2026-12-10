import { StyleSheet, Text, View } from 'react-native';

import type { ItinerarioPropuesta } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton, Icono } from '@/shared/ui';

import {
  etiquetaDuracion,
  etiquetaTotal,
  etiquetaModo,
  formatearDuracion,
  formatearMxn,
  modoDeParametros,
  textoAvisoLocal,
  textoDia,
  textoDistanciaTotal,
} from '../formato';
import {
  construirSegmentos,
  type CoordenadaPoi,
} from '../services/polyline';
import {
  claveDia,
  claveParada,
  ICONOS,
  REGION_VIVA,
  ROLES,
  TESTID,
  TIPO_BANNER,
  VARIANTE,
} from '../types';
import { AlertasItinerario } from './AlertasItinerario';
import { DesgloseCosto } from './DesgloseCosto';
import { ParadaItem } from './ParadaItem';
import { TrazadoMapa } from './TrazadoMapa';

type Props = {
  propuesta: ItinerarioPropuesta;
  /** Número de candidatos usados por la generación local. */
  candidatos?: number;
  /** POIs descartados por falta de datos (generación local). */
  omitidos?: number;
  /** Coordenadas locales por POI para el trazo recto sin polyline. */
  coordenadas?: Readonly<Record<string, CoordenadaPoi>>;
  onGuardar?: () => void;
  guardando?: boolean;
  guardado?: boolean;
  onEditar?: () => void;
  onDividirDias?: () => void;
  onVerAlternativa?: (poiId: string) => void;
  onAbrirPoi?: (poiId: string) => void;
  /** Detalle de un itinerario ya guardado: sin botones de edición. */
  soloLectura?: boolean;
};

/** Resultado con costo/duración, paradas, desglose y alertas (FRONT-06). */
export function ResultadoItinerario({
  propuesta,
  candidatos = 0,
  omitidos = 0,
  coordenadas,
  onGuardar,
  guardando = false,
  guardado = false,
  onEditar,
  onDividirDias,
  onVerAlternativa,
  onAbrirPoi,
  soloLectura = false,
}: Props) {
  const total = formatearMxn(propuesta.costoTotalMxn);
  const duracion = formatearDuracion(propuesta.duracionTotalMin);
  const avisoLocal =
    propuesta.origen === 'local'
      ? textoAvisoLocal(propuesta.datosActualizadosA, candidatos, omitidos)
      : null;
  const totalParadas = propuesta.dias.reduce((suma, dia) => suma + dia.paradas.length, 0);
  const hayTraslados = propuesta.dias.some((dia) =>
    dia.paradas.some((parada) => parada.traslado !== null),
  );
  const modo = etiquetaModo(modoDeParametros(propuesta.parametros));
  const distanciaM = propuesta.distanciaTotalM;
  const segmentos = propuesta.dias.flatMap((dia) =>
    construirSegmentos(
      dia.paradas.map((parada) => ({
        poiId: parada.poiId,
        polyline: parada.traslado?.polyline,
      })),
      coordenadas ?? {},
    ),
  );
  const etiquetaDistanciaTotal =
    distanciaM === undefined
      ? null
      : `${t('itinerarios.resultado.distancia')}: ${textoDistanciaTotal(distanciaM)}`;

  return (
    <View
      accessibilityLiveRegion={REGION_VIVA.educada}
      style={estilos.contenedor}
      testID={TESTID.resultado}
    >
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {t('itinerarios.resultado.titulo')}
      </Text>

      {avisoLocal !== null ? (
        <Banner
          mensaje={avisoLocal}
          testID={TESTID.avisoLocal}
          tipo={TIPO_BANNER.aviso}
          titulo={t('itinerarios.local.titulo')}
        />
      ) : null}

      <View style={estilos.resumen}>
        <View
          accessible
          accessibilityLabel={etiquetaTotal(total)}
          style={estilos.bloqueResumen}
        >
          <Icono color={colores.azulProfundo} name={ICONOS.dinero} size={20} />
          <Text allowFontScaling style={estilos.etiqueta}>
            {t('itinerarios.resultado.total')}
          </Text>
          <Text allowFontScaling style={estilos.valor} testID={TESTID.resultadoTotal}>
            {total}
          </Text>
        </View>

        <View
          accessible
          accessibilityLabel={etiquetaDuracion(duracion)}
          style={estilos.bloqueResumen}
        >
          <Icono color={colores.azulProfundo} name={ICONOS.reloj} size={20} />
          <Text allowFontScaling style={estilos.etiqueta}>
            {t('itinerarios.resultado.duracionTotal')}
          </Text>
          <Text allowFontScaling style={estilos.valor} testID={TESTID.resultadoDuracion}>
            {duracion}
          </Text>
        </View>

        <View accessible style={estilos.bloqueResumen}>
          <Icono color={colores.azulProfundo} name={ICONOS.ruta} size={20} />
          <Text allowFontScaling style={estilos.etiqueta}>
            {t('itinerarios.resultado.modo')}
          </Text>
          <Text allowFontScaling style={estilos.valor} testID={TESTID.resultadoModo}>
            {modo}
          </Text>
        </View>

        {distanciaM !== undefined && distanciaM > 0 ? (
          <View
            accessible
            accessibilityLabel={etiquetaDistanciaTotal ?? undefined}
            style={estilos.bloqueResumen}
          >
            <Icono color={colores.azulProfundo} name={ICONOS.ruta} size={20} />
            <Text allowFontScaling style={estilos.etiqueta}>
              {t('itinerarios.resultado.distancia')}
            </Text>
            <Text allowFontScaling style={estilos.valor} testID={TESTID.resultadoDistancia}>
              {textoDistanciaTotal(distanciaM)}
            </Text>
          </View>
        ) : null}

        <View accessible style={estilos.bloqueResumen}>
          <Text allowFontScaling style={estilos.valor}>
            {String(propuesta.dias.length)}
          </Text>
          <Text allowFontScaling style={estilos.etiqueta}>
            {t('itinerarios.resultado.dias')}
          </Text>
        </View>

        <View accessible style={estilos.bloqueResumen}>
          <Text allowFontScaling style={estilos.valor}>
            {String(totalParadas)}
          </Text>
          <Text allowFontScaling style={estilos.etiqueta}>
            {t('itinerarios.resultado.destinos')}
          </Text>
        </View>
      </View>

      {hayTraslados ? (
        <Text allowFontScaling style={estilos.ayuda}>
          {t('itinerarios.resultado.estimacionTraslados')}
        </Text>
      ) : null}

      {segmentos.length > 0 ? (
        <View style={estilos.mapa}>
          <Text
            accessibilityRole={ROLES.encabezado}
            allowFontScaling
            style={estilos.diaTitulo}
          >
            {t('itinerarios.resultado.mapa')}
          </Text>
          <TrazadoMapa segmentos={segmentos} testID={TESTID.resultadoMapa} />
        </View>
      ) : null}

      <View style={estilos.presupuesto}>
        <Icono
          color={
            propuesta.dentroDePresupuesto
              ? colores.verdeAventuraTexto
              : colores.errorTexto
          }
          name={propuesta.dentroDePresupuesto ? ICONOS.dentro : ICONOS.fuera}
          size={20}
        />
        <Text
          allowFontScaling
          style={[
            estilos.estadoPresupuesto,
            {
              color: propuesta.dentroDePresupuesto
                ? colores.verdeAventuraTexto
                : colores.errorTexto,
            },
          ]}
        >
          {propuesta.dentroDePresupuesto
            ? t('itinerarios.resultado.dentroPresupuesto')
            : t('itinerarios.resultado.fueraPresupuesto')}
        </Text>
      </View>

      {propuesta.dias.length === 0 ? (
        <Text allowFontScaling style={estilos.mensaje}>
          {t('itinerarios.resultado.sinParadas')}
        </Text>
      ) : (
        propuesta.dias.map((dia) => (
          <View key={claveDia(dia.dia, dia.fecha)} style={estilos.dia}>
            <Text
              accessibilityRole={ROLES.encabezado}
              allowFontScaling
              style={estilos.diaTitulo}
            >
              {textoDia(dia.dia, dia.fecha)}
            </Text>
            {/* Timeline vertical (DESIGN.md §6.11): guía verde + puntos. */}
            <View style={estilos.paradas}>
              <View style={estilos.guia} />
              {dia.paradas.map((parada) => (
                <ParadaItem
                  dia={dia.dia}
                  key={claveParada(dia.dia, parada.orden, parada.poiId)}
                  onAbrirPoi={onAbrirPoi}
                  parada={parada}
                />
              ))}
            </View>
          </View>
        ))
      )}

      <DesgloseCosto
        desglose={propuesta.desglose}
        total={propuesta.costoTotalMxn}
      />

      <AlertasItinerario
        advertencias={propuesta.advertencias}
        onDividirDias={soloLectura ? undefined : onDividirDias}
        onVerAlternativa={soloLectura ? undefined : onVerAlternativa}
        sugerencias={propuesta.sugerencias}
      />

      {!soloLectura && onGuardar !== undefined ? (
        <View style={estilos.guardar}>
          <Boton
            cargando={guardando}
            etiqueta={
              guardando
                ? t('itinerarios.resultado.guardando')
                : t('itinerarios.resultado.guardar')
            }
            onPress={onGuardar}
            testID={TESTID.guardar}
            variante={VARIANTE.primario}
          />
          <Text allowFontScaling style={estilos.ayuda}>
            {t('itinerarios.resultado.guardarAyuda')}
          </Text>
        </View>
      ) : null}

      {!soloLectura && onEditar !== undefined ? (
        <Boton
          etiqueta={t('itinerarios.formulario.editar')}
          onPress={onEditar}
          testID={TESTID.editar}
          variante={VARIANTE.texto}
        />
      ) : null}

      {guardado ? (
        <Text
          accessibilityLiveRegion={REGION_VIVA.educada}
          allowFontScaling
          style={estilos.guardado}
        >
          {t('itinerarios.resultado.guardado')}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.lg,
  },
  titulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  resumen: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.md,
  },
  bloqueResumen: {
    flexGrow: 1,
    minWidth: 140,
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  etiqueta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  valor: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    fontWeight: '700',
  },
  presupuesto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  estadoPresupuesto: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    flexShrink: 1,
  },
  mensaje: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
  },
  dia: {
    gap: espacio.sm,
  },
  mapa: {
    gap: espacio.sm,
  },
  /** Contenedor del timeline del día, con línea guía verde continua. */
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
  diaTitulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  guardado: {
    ...tipografia.secundario,
    color: colores.verdeAventuraTexto,
    fontWeight: '600',
  },
  guardar: {
    gap: espacio.xs,
  },
  ayuda: {
    ...tipografia.pie,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
});
