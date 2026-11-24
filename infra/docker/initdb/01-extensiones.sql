-- DB-01 — Inicialización del contenedor de desarrollo.
-- Se ejecuta UNA sola vez, al crear el volumen de datos.
-- trekko_dev la crea la imagen a partir de POSTGRES_DB; aquí se crea trekko_test
-- y se instalan las extensiones en ambas bases.

CREATE DATABASE trekko_test;

\connect trekko_dev
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

\connect trekko_test
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
