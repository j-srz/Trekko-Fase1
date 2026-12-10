import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { TarjetaSuscripcion } from '@/features/prestador/components/TarjetaSuscripcion';
import { useNegocio } from '@/features/prestador/hooks/useNegocio';
import { TESTID, TIPO_BANNER } from '@/features/prestador/types';
import { Banner, Cabecera, Cargando, EstadoVacio, Pantalla } from '@/shared/ui';

/** Suscripción del negocio en modo lectura (no hay pago móvil en Fase 1). */
export default function PantallaSuscripcion() {
  const router = useRouter();
  const {
    negocio,
    cargando,
    errorCarga,
    sinPrestador,
    sinNegocio,
    recargar,
  } = useNegocio();

  const vacio = sinPrestador
    ? t('prestador.suscripcion.sinPrestador')
    : sinNegocio
      ? t('prestador.suscripcion.sinNegocio')
      : null;

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.suscripcion.titulo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.cargando')} /> : null}

      {!cargando && vacio !== null ? (
        <EstadoVacio mensaje={vacio} titulo={t('prestador.suscripcion.titulo')} />
      ) : null}

      {!cargando && negocio !== null ? (
        <TarjetaSuscripcion
          suscripcion={negocio.suscripcion}
          testID={TESTID.panelSuscripcion}
        />
      ) : null}
    </Pantalla>
  );
}
