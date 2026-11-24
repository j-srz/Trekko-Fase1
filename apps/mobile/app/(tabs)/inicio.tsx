import { cadenas } from '@/core/i18n/es';
import { EstadoVacio, Pantalla } from '@/shared/ui';

/** Placeholder de FRONT-04: directorio e inicio. */
export default function PantallaInicio() {
  return (
    <Pantalla titulo={cadenas.pestanas.inicio}>
      <EstadoVacio mensaje={cadenas.inicio.mensaje} />
    </Pantalla>
  );
}
