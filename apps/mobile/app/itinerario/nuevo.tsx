import { StyleSheet, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { FormularioItinerario } from '@/features/itinerarios/components/FormularioItinerario';
import { ResultadoItinerario } from '@/features/itinerarios/components/ResultadoItinerario';
import { tituloPorDefecto } from '@/features/itinerarios/formato';
import { useGenerarItinerario } from '@/features/itinerarios/hooks/useGenerarItinerario';
import { useGuardarItinerario } from '@/features/itinerarios/hooks/useGuardarItinerario';
import { TIPO_BANNER, VARIANTE } from '@/features/itinerarios/types';
import { Banner, Boton, Pantalla } from '@/shared/ui';

/** Formulario, resultado y guardado de un itinerario (FRONT-06). */
export default function PantallaNuevoItinerario() {
  const router = useRouter();
  const generar = useGenerarItinerario();
  const guardar = useGuardarItinerario();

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
      router.replace(`/itinerario/${vista.id}`);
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

  return (
    <Pantalla conScroll titulo={t('itinerarios.nuevo')}>
      <Boton
        etiqueta={t('itinerarios.volver')}
        onPress={() => router.back()}
        variante={VARIANTE.texto}
      />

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
