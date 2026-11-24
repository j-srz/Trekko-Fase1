import { cadenas } from '@/core/i18n/es';
import { EstadoVacio, Pantalla } from '@/shared/ui';

/** Placeholder de FRONT-05: mapa. */
export default function PantallaMapa() {
  return (
    <Pantalla titulo={cadenas.pestanas.mapa}>
      <EstadoVacio mensaje={cadenas.mapa.mensaje} />
    </Pantalla>
  );
}
