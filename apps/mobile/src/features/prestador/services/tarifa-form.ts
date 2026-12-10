/** Valores iniciales del formulario de tarifa. */
import type { Tarifa } from '@trekko/contracts';

import type { DatosTarifaForm } from './tarifas.service';

export function tarifaVacia(): DatosTarifaForm {
  return {
    nombre: '',
    tipoPersona: 'adulto',
    precio: '',
    unidad: 'persona',
    condiciones: '',
    vigenciaInicio: '',
    vigenciaFin: '',
    esBase: false,
  };
}

export function tarifaDesde(tarifa: Tarifa): DatosTarifaForm {
  return {
    nombre: tarifa.nombre,
    tipoPersona: tarifa.tipoPersona,
    precio: String(tarifa.precio),
    unidad: tarifa.unidad,
    condiciones: tarifa.condiciones ?? '',
    vigenciaInicio: tarifa.vigenciaInicio ?? '',
    vigenciaFin: tarifa.vigenciaFin ?? '',
    esBase: tarifa.esBase,
  };
}
