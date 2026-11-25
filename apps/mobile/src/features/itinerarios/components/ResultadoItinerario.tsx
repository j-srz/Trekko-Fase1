import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { ItinerarioPropuesta } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton } from '@/shared/ui';

import {
  etiquetaDuracion,
  etiquetaTotal,
  formatearDuracion,
  formatearMxn,
  textoAvisoLocal,
  textoDia,
} from '../formato';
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

type Props = {
  propuesta: ItinerarioPropuesta;
  /** Número de candidatos usados por la generación local. */
  candidatos?: number;
  /** POIs descartados por falta de datos (generación local). */
  omitidos?: number;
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
          <Ionicons name={ICONOS.dinero} size={20} color={colores.azulProfundo} />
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
          <Ionicons name={ICONOS.reloj} size={20} color={colores.azulProfundo} />
          <Text allowFontScaling style={estilos.etiqueta}>
            {t('itinerarios.resultado.duracionTotal')}
          </Text>
          <Text allowFontScaling style={estilos.valor} testID={TESTID.resultadoDuracion}>
            {duracion}
          </Text>
        </View>
      </View>

      <View style={estilos.presupuesto}>
        <Ionicons
          name={propuesta.dentroDePresupuesto ? ICONOS.dentro : ICONOS.fuera}
          size={20}
          color={
            propuesta.dentroDePresupuesto
              ? colores.verdeAventuraTexto
              : colores.errorTexto
          }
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
            {dia.paradas.map((parada) => (
              <ParadaItem
                dia={dia.dia}
                key={claveParada(dia.dia, parada.orden, parada.poiId)}
                onAbrirPoi={onAbrirPoi}
                parada={parada}
              />
            ))}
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
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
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
  diaTitulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  guardado: {
    ...tipografia.secundario,
    color: colores.verdeAventuraTexto,
    fontWeight: '600',
  },
});
