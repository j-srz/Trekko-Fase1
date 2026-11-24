/** Registro CSV con el número de línea (1-based) donde inicia. */
export interface RegistroCsv {
  linea: number;
  campos: string[];
}

/**
 * Parser CSV mínimo compatible con RFC 4180: comillas dobles, comillas
 * escapadas (`""`), comas y saltos de línea dentro de un campo. El archivo del
 * importador incluye JSON con comas, por eso no basta con `split(',')`.
 */
export function parsearCsv(contenido: string): RegistroCsv[] {
  const registros: RegistroCsv[] = [];
  let campos: string[] = [];
  let campo = '';
  let enComillas = false;
  let linea = 1;
  let lineaRegistro = 1;
  let indice = contenido.charCodeAt(0) === 0xfeff ? 1 : 0;

  for (; indice < contenido.length; indice += 1) {
    const caracter = contenido[indice];

    if (enComillas) {
      if (caracter === '"') {
        if (contenido[indice + 1] === '"') {
          campo += '"';
          indice += 1;
        } else {
          enComillas = false;
        }
      } else {
        if (caracter === '\n') {
          linea += 1;
        }
        campo += caracter;
      }
      continue;
    }

    if (caracter === '"') {
      enComillas = true;
    } else if (caracter === ',') {
      campos.push(campo);
      campo = '';
    } else if (caracter === '\r') {
      // Se ignora: los saltos se cuentan con '\n' (CRLF o LF).
    } else if (caracter === '\n') {
      campos.push(campo);
      registros.push({ linea: lineaRegistro, campos });
      campos = [];
      campo = '';
      linea += 1;
      lineaRegistro = linea;
    } else {
      campo += caracter;
    }
  }

  if (campo.length > 0 || campos.length > 0) {
    campos.push(campo);
    registros.push({ linea: lineaRegistro, campos });
  }

  // Líneas totalmente vacías al final no son filas de datos.
  return registros.filter((registro) =>
    registro.campos.some((valor) => valor.trim().length > 0),
  );
}
