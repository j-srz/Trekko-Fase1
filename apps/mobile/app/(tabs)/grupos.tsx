import { cadenas } from '@/core/i18n/es';
import { EstadoVacio, Pantalla } from '@/shared/ui';

/** Placeholder de Fase 2: grupos y rutas comunitarias. */
export default function PantallaGrupos() {
  return (
    <Pantalla titulo={cadenas.pestanas.grupos}>
      <EstadoVacio mensaje={cadenas.grupos.mensaje} />
    </Pantalla>
  );
}
