import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { FormularioItinerario } from '@/features/itinerarios/components/FormularioItinerario';
import { ResultadoItinerario } from '@/features/itinerarios/components/ResultadoItinerario';
import { tituloPorDefecto } from '@/features/itinerarios/formato';
import { useGenerarItinerario } from '@/features/itinerarios/hooks/useGenerarItinerario';
import { useGuardarItinerario } from '@/features/itinerarios/hooks/useGuardarItinerario';
import { PASO, TIPO_BANNER, TOTAL_PASOS } from '@/features/itinerarios/types';
import { Banner, Cabecera, Pantalla, ProgresoPasos } from '@/shared/ui';

const PASOS_ASISTENTE = [
  t('itinerarios.wizard.pasos.viaje'),
  t('itinerarios.wizard.pasos.intereses'),
  t('itinerarios.wizard.pasos.logistica'),
  t('itinerarios.wizard.pasos.resumen'),
];

const PASOS_REVISION = [
  t('itinerarios.wizard.pasos.confirmadas'),
  t('itinerarios.wizard.pasos.revision'),
];

/** Asistente de 4 pasos y revisión del itinerario generado (FRONT-06, UI-01). */
export default function PantallaNuevoItinerario() {
  const router = useRouter();
  const generar = useGenerarItinerario();
  const guardar = useGuardarItinerario();
  const [paso, setPaso] = useState<number>(PASO.viaje);

  const municipio =
    generar.municipios.find((item) => item.id === generar.valores.municipioId) ??
    null;

  const onGuardar = async () => {
    if (generar.resultado === null) {
      return;
    }
    const titulo = tituloPorDefecto(
      municipio?.nombre ?? t('itinerarios.titulo'),
      generar.valores.fecha,
    );
    const vista = await guardar.guardar(generar.resultado.propuesta, titulo);
    if (vista !== null) {
      // El diseño muestra el aviso «Itinerario guardado» en la lista (UI-01-17).
      router.replace('/itinerario?guardado=1');
    }
  };

  const error = generar.error ?? guardar.error;

  // Reintenta la acción que falló: catálogos, generación o guardado.
  const reintentar = () => {
    if (generar.catalogosVacios) {
      void generar.recargarCatalogos();
      return;
    }
    if (generar.resultado === null) {
      void generar.generar();
      return;
    }
    void onGuardar();
  };

  // Con resultado, «volver» regresa al asistente; en el paso 1 sale de la pantalla.
  const atras = () => {
    if (generar.resultado !== null) {
      generar.editar();
      return;
    }
    if (paso > PASO.viaje) {
      setPaso(paso - 1);
      return;
    }
    router.back();
  };

  const siguiente = () => setPaso((actual) => Math.min(actual + 1, TOTAL_PASOS));

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={atras} titulo={t('itinerarios.nuevo')} />

      {generar.resultado === null ? (
        <ProgresoPasos actual={paso - 1} pasos={PASOS_ASISTENTE} />
      ) : (
        <ProgresoPasos actual={1} pasos={PASOS_REVISION} />
      )}

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={reintentar}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      <View style={estilos.contenido}>
        {generar.resultado === null ? (
          <FormularioItinerario
            categorias={generar.categorias}
            catalogosVacios={generar.catalogosVacios}
            cargando={generar.cargandoCatalogos}
            errores={generar.errores}
            generando={generar.generando}
            municipios={generar.municipios}
            onAlternarInteres={generar.alternarInteres}
            onCambiar={generar.cambiar}
            onGenerar={() => void generar.generar()}
            onIrAPaso={setPaso}
            onSiguiente={siguiente}
            paso={paso}
            valores={generar.valores}
          />
        ) : (
          <ResultadoItinerario
            candidatos={generar.resultado.candidatos}
            guardando={guardar.guardando}
            omitidos={generar.resultado.omitidos}
            onAbrirPoi={(poiId) => router.push(`/poi/${poiId}`)}
            onDividirDias={() => void generar.dividirEnDosDias()}
            onEditar={generar.editar}
            onGuardar={() => void onGuardar()}
            onVerAlternativa={(poiId) => router.push(`/poi/${poiId}`)}
            propuesta={generar.resultado.propuesta}
          />
        )}
      </View>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    gap: espacio.md,
  },
});
