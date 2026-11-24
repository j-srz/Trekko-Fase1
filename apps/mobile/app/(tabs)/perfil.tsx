import { cadenas } from '@/core/i18n/es';
import { EstadoVacio, Pantalla } from '@/shared/ui';

/** Placeholder de FRONT-08: perfil, check-in y reseñas. */
export default function PantallaPerfil() {
  return (
    <Pantalla titulo={cadenas.pestanas.perfil}>
      <EstadoVacio mensaje={cadenas.perfil.mensaje} />
    </Pantalla>
  );
}
