import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { FormularioActividad } from '@/features/prestador/components/FormularioActividad';
import { useActividad } from '@/features/prestador/hooks/useActividad';
import { actividadVacia } from '@/features/prestador/services/actividad-form';
import type { DatosActividadForm } from '@/features/prestador/services/actividades.service';
import { RUTAS_PRESTADOR, TIPO_BANNER } from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Pantalla,
} from '@/shared/ui';

/** Alta de una actividad (POST /actividades, E-50). */
export default function PantallaNuevaActividad() {
  const router = useRouter();
  const {
    lugares,
    servicios,
    cargando,
    sinPerfil,
    errorCarga,
    guardando,
    errorGuardar,
    errores,
    guardar,
    recargar,
  } = useActividad();

  const guardarActividad = async (datos: DatosActividadForm) => {
    const creada = await guardar(datos);
    if (creada) {
      router.replace(RUTAS_PRESTADOR.actividades);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.actividad.tituloNuevo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.actividad.cargando')} /> : null}

      {!cargando && sinPerfil ? (
        <>
          <EstadoVacio
            mensaje={t('prestador.negocio.sinPrestador')}
            titulo={t('prestador.sinPerfilTitulo')}
          />
          <Boton
            etiqueta={t('prestador.negocio.irAlPanel')}
            onPress={() => router.replace(RUTAS_PRESTADOR.panel)}
          />
        </>
      ) : null}

      {!cargando && errorCarga === null && !sinPerfil ? (
        <FormularioActividad
          error={errorGuardar}
          errores={errores}
          etiquetaGuardando={t('prestador.actividad.guardando')}
          etiquetaGuardar={t('prestador.actividad.guardar')}
          guardando={guardando}
          inicial={actividadVacia()}
          lugares={lugares}
          onGuardar={(datos) => void guardarActividad(datos)}
          servicios={servicios}
        />
      ) : null}
    </Pantalla>
  );
}
