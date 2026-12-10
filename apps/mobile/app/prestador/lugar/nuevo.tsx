import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { FormularioLugar } from '@/features/prestador/components/FormularioLugar';
import { useLugar } from '@/features/prestador/hooks/useLugar';
import { useOpcionesCatalogo } from '@/features/prestador/hooks/useOpcionesCatalogo';
import { lugarVacio } from '@/features/prestador/services/lugar-form';
import { RUTAS_PRESTADOR, TIPO_BANNER } from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Pantalla,
} from '@/shared/ui';

/** Alta de un lugar del negocio (POST /negocios/:id/lugares). */
export default function PantallaNuevoLugar() {
  const router = useRouter();
  const { cargando, sinNegocio, errorCarga, guardando, errorGuardar, errores, guardar, recargar } =
    useLugar();
  const { categorias, municipios } = useOpcionesCatalogo();

  const guardarLugar = async (datos: Parameters<typeof guardar>[0]) => {
    const creado = await guardar(datos);
    if (creado) {
      router.replace(RUTAS_PRESTADOR.negocio);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.lugar.tituloNuevo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.lugar.cargando')} /> : null}

      {!cargando && errorCarga === null && sinNegocio ? (
        <>
          <EstadoVacio
            mensaje={t('prestador.lugar.sinNegocioDetalle')}
            titulo={t('prestador.lugar.sinNegocio')}
          />
          <Boton
            etiqueta={t('prestador.negocio.titulo')}
            onPress={() => router.replace(RUTAS_PRESTADOR.negocio)}
          />
        </>
      ) : null}

      {!cargando && errorCarga === null && !sinNegocio ? (
        <FormularioLugar
          categorias={categorias}
          error={errorGuardar}
          errores={errores}
          etiquetaGuardando={t('prestador.lugar.guardando')}
          etiquetaGuardar={t('prestador.lugar.guardar')}
          guardando={guardando}
          inicial={lugarVacio()}
          municipios={municipios}
          onGuardar={(datos) => void guardarLugar(datos)}
        />
      ) : null}
    </Pantalla>
  );
}
