import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { FormularioPrestador } from '@/features/prestador/components/FormularioPrestador';
import { usePrestador } from '@/features/prestador/hooks/usePrestador';
import { RUTAS_PRESTADOR, TESTID, type DatosPrestadorForm } from '@/features/prestador/types';
import { Cabecera, Pantalla } from '@/shared/ui';

/** Alta del perfil de prestador (POST /prestadores, E-47). */
export default function PantallaRegistroPrestador() {
  const router = useRouter();
  const { crear, guardando, errorGuardar, errores } = usePrestador();

  const guardar = async (datos: DatosPrestadorForm) => {
    const creado = await crear(datos);
    if (creado) {
      router.replace(RUTAS_PRESTADOR.panel);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.registro.titulo')} />
      <FormularioPrestador
        error={errorGuardar}
        errores={errores}
        etiquetaGuardando={t('prestador.registro.creando')}
        etiquetaGuardar={t('prestador.registro.crear')}
        guardando={guardando}
        onGuardar={(datos) => void guardar(datos)}
        testIDGuardar={TESTID.registroGuardar}
        testIDNombre={TESTID.registroNombre}
      />
    </Pantalla>
  );
}
