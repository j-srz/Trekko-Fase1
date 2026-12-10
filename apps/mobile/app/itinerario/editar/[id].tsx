import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import {
  EditorItinerario,
  paradasEditables,
} from '@/features/itinerarios/components/EditorItinerario';
import { useItinerarioDetalle } from '@/features/itinerarios/hooks/useItinerarios';
import { useSugerenciasParada } from '@/features/itinerarios/hooks/useSugerenciasParada';
import { TIPO_BANNER } from '@/features/itinerarios/types';
import { Banner, Cargando, EstadoVacio, Pantalla } from '@/shared/ui';

/**
 * Edición de paradas de un itinerario guardado (UI-01, Edición 01–05). Lee el
 * itinerario local; los cambios son de sesión porque no hay endpoint de edición.
 */
export default function PantallaEditarItinerario() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { conectado } = useConectividad();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const { itinerario, cargando, error, recargar } = useItinerarioDetalle({
    id: id ?? '',
    conectado,
  });

  const paradas = useMemo(
    () => (itinerario === null ? [] : paradasEditables(itinerario.propuesta)),
    [itinerario],
  );
  const excluirIds = useMemo(
    () => paradas.map((parada) => parada.poiId),
    [paradas],
  );
  const { sugerencias, cargando: cargandoSugerencias } = useSugerenciasParada({
    municipioId: itinerario?.propuesta.parametros.municipioId ?? null,
    excluirIds,
  });

  return (
    <Pantalla conScroll>
      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={recargar}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      {cargando && itinerario === null ? (
        <Cargando mensaje={t('itinerarios.detalle.cargando')} />
      ) : itinerario === null ? (
        <EstadoVacio
          mensaje={t('itinerarios.detalle.noEncontradoDetalle')}
          titulo={t('itinerarios.detalle.noEncontrado')}
        />
      ) : (
        <View style={estilos.contenido}>
          <EditorItinerario
            cargandoSugerencias={cargandoSugerencias}
            key={itinerario.id}
            onVolver={() => router.back()}
            paradasIniciales={paradas}
            sugerencias={sugerencias}
          />
        </View>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.md,
  },
});
