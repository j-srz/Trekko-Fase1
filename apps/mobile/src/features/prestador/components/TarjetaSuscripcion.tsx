import { StyleSheet, Text, View } from 'react-native';

import type { SuscripcionResumen } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Insignia, Tarjeta } from '@/shared/ui';

import { ROLES, TONO_INSIGNIA } from '../types';

const PLANES: Record<string, string> = {
  gratuito: t('prestador.suscripcion.planes.gratuito'),
  premium: t('prestador.suscripcion.planes.premium'),
};

const ESTADOS: Record<string, string> = {
  pendiente: t('prestador.suscripcion.estados.pendiente'),
  activa: t('prestador.suscripcion.estados.activa'),
  vencida: t('prestador.suscripcion.estados.vencida'),
  cancelada: t('prestador.suscripcion.estados.cancelada'),
};

type Props = {
  suscripcion: SuscripcionResumen | null;
  testID?: string;
};

/**
 * Lectura de la suscripción que devuelve `GET /negocios/mio`. No hay flujo de
 * pago en el móvil: A-03 es del panel admin y la contratación la hace el equipo.
 */
export function TarjetaSuscripcion({ suscripcion, testID }: Props) {
  if (suscripcion === null) {
    return (
      <Tarjeta testID={testID}>
        <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
          {t('prestador.suscripcion.sinSuscripcionTitulo')}
        </Text>
        <Text allowFontScaling style={estilos.texto}>
          {t('prestador.suscripcion.sinSuscripcionDetalle')}
        </Text>
      </Tarjeta>
    );
  }

  const vigencia =
    suscripcion.vigenciaInicio === null && suscripcion.vigenciaFin === null
      ? t('prestador.suscripcion.sinVigencia')
      : `${suscripcion.vigenciaInicio ?? '—'} → ${suscripcion.vigenciaFin ?? '—'}`;

  return (
    <Tarjeta accessibilityLabel={t('prestador.suscripcion.titulo')} testID={testID}>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {t('prestador.suscripcion.titulo')}
      </Text>
      <View style={estilos.fila}>
        <Text allowFontScaling style={estilos.etiqueta}>
          {t('prestador.suscripcion.plan')}
        </Text>
        <Insignia etiqueta={PLANES[suscripcion.plan] ?? suscripcion.plan} tono={TONO_INSIGNIA.verde} />
      </View>
      <View style={estilos.fila}>
        <Text allowFontScaling style={estilos.etiqueta}>
          {t('prestador.suscripcion.estado')}
        </Text>
        <Text allowFontScaling style={estilos.valor}>
          {ESTADOS[suscripcion.estado] ?? suscripcion.estado}
        </Text>
      </View>
      <View style={estilos.fila}>
        <Text allowFontScaling style={estilos.etiqueta}>
          {t('prestador.suscripcion.vigencia')}
        </Text>
        <Text allowFontScaling style={estilos.valor}>
          {vigencia}
        </Text>
      </View>
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  texto: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.md,
  },
  etiqueta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  valor: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
    textAlign: 'right',
    flexShrink: 1,
  },
});
