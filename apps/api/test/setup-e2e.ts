/**
 * Setup global de Jest (todas las suites).
 * Regla dura de DB-01/AGENTS.md: las pruebas NUNCA apuntan a trekko_dev.
 * La app se conecta con DATABASE_URL, así que la sobreescribimos con
 * TEST_DATABASE_URL (existe gracias a la decisión DB01-04).
 */
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL ?? '';
