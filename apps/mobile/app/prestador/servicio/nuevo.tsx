import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { FormularioServicio } from '@/features/prestador/components/FormularioServicio';
import { useServicio } from '@/features/prestador/hooks/useServicio';
import type { DatosServicioForm } from '@/features/prestador/services/servicios.service';
import { servicioVacio } from '@/features/prestador/services/servicio-form';
import { RUTAS_PRESTADOR, TIPO_BANNER } from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Pantalla,
} from '@/shared/ui';

/** Alta de un servicio (POST /servicios, E-49). */
export default function PantallaNuevoServicio() {
  const router = useRouter();
  const {
    lugares,
    cargando,
    sinPerfil,
    errorCarga,
    guardando,
    errorGuardar,
    errores,
    guardar,
    recargar,
  } = useServicio();

  const guardarServicio = async (datos: DatosServicioForm) => {
    const creado = await guardar(datos);
    if (creado) {
      router.replace(RUTAS_PRESTADOR.servicios);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.servicio.tituloNuevo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.servicio.cargando')} /> : null}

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
        <FormularioServicio
          error={errorGuardar}
          errores={errores}
          etiquetaGuardando={t('prestador.servicio.guardando')}
          etiquetaGuardar={t('prestador.servicio.guardar')}
          guardando={guardando}
          inicial={servicioVacio()}
          lugares={lugares}
          onGuardar={(datos) => void guardarServicio(datos)}
        />
      ) : null}
    </Pantalla>
  );
}
