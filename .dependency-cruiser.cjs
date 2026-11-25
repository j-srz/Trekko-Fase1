/**
 * Reglas de frontera de módulos (BACK-01 tarea 9; 01_REGLAS_GLOBALES §2.2).
 * Se ejecutan con: pnpm --filter api lint:arch
 * (el script cambia al raíz del repo antes de invocar depcruise, así que las
 * rutas de abajo son relativas a la raíz).
 */
module.exports = {
  forbidden: [
    {
      name: 'no-cross-module-internals',
      comment:
        '01 §2.2 R1: un módulo solo puede importar de otro vía modules/<otro>/index.ts',
      severity: 'error',
      from: { path: '^apps/api/src/modules/([^/]+)/' },
      to: {
        path: '^apps/api/src/modules/([^/]+)/',
        pathNot: [
          // Mismo módulo ($1 capturado del from.path): siempre permitido.
          // Sin escape: dependency-cruiser sustituye $1 y compila el regex.
          // Con `\$1`, los módulos que empiezan por c/n/r/t/u/x/b/f/v se
          // interpretaban como escapes de control y el permiso no aplicaba
          // (hallazgo de BACK-03, decisión B0103-11).
          '^apps/api/src/modules/$1/',
          // API pública de un módulo ajeno.
          '^apps/api/src/modules/[^/]+/index\\.ts$',
        ],
      },
    },
    {
      name: 'sql-only-in-repositories',
      comment:
        '01 §2.2 R3: SQL y acceso a BD solo desde repositories/; también se prohíbe @nestjs/typeorm en controllers y services',
      severity: 'error',
      from: { path: '^apps/api/src/modules/[^/]+/(controllers|services)/' },
      // El spec externo se resuelve a una ruta real de node_modules/.pnpm
      // (pnpm); el patrón cubre typeorm y @nestjs/typeorm en sus dos formas.
      to: { path: 'node_modules[\\\\/](typeorm|@nestjs[\\\\/]typeorm)' },
    },
    {
      name: 'contracts-no-logic',
      comment: '01 §2: packages/contracts es de tipos/enums/constantes, sin lógica de apps',
      severity: 'error',
      from: { path: '^packages/contracts/' },
      // Sin anclas: cubre rutas resueltas ('apps/api/src/…') y specs sin
      // resolver ('../../apps/api/src/…').
      to: { path: 'apps/api/src' },
    },
    {
      name: 'itinerario-core-puro',
      comment:
        '01 §2.2 R6: packages/itinerario-core no importa Node, Nest, React ni Expo',
      severity: 'error',
      from: { path: '^packages/itinerario-core/src/' },
      to: {
        path: '^(node:)?(fs|path|os|crypto|http|https|net|tls|stream|util|url|zlib|child_process|worker_threads|cluster|dgram|dns|events|readline|repl|tty|v8|vm)$|node_modules[\\\\/](@nestjs|react|react-native|expo|typeorm|pg)',
      },
    },
  ],
  options: {
    // No seguimos dentro de node_modules: solo importa el grafo propio.
    doNotFollow: { path: 'node_modules' },
    // El resolver de TypeScript resuelve los imports relativos (anexa .ts)
    // y deja los externos como specs bare ('typeorm'), que es lo que matchean
    // las reglas.
    tsConfig: { fileName: 'apps/api/tsconfig.json' },
    // Cuenta también los imports usados solo como TIPO (p. ej. un
    // `constructor(private ds: DataSource)`) que TypeScript eliminaría al
    // transpilar: sin esto, sql-only-in-repositories no los vería.
    tsPreCompilationDeps: true,
  },
};
