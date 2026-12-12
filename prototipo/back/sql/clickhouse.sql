-- Esquema de la capa analítica de Llegó en ClickHouse Cloud.
-- Lo ejecuta una persona del equipo (SQL console o `npm run clickhouse:cargar`), no el asistente.
-- Ninguna tabla guarda cédulas, nombres ni teléfonos.

CREATE DATABASE IF NOT EXISTS llego;

-- Un evento por acción: consulta, entrega, confirmacion, sin_confirmar, disputa,
-- duplicado_evitado, cedula_bloqueada o reporte.
CREATE TABLE IF NOT EXISTS llego.eventos
(
    ts         DateTime64(3),
    tipo       LowCardinality(String),
    programa   LowCardinality(String),
    ciudad     LowCardinality(String),
    lugar      String,
    fuente     LowCardinality(String),
    apoyo      LowCardinality(String),
    resultado  LowCardinality(String),
    persona    String,          -- HMAC-SHA256 truncado del identificador interno, con sal secreta
    valor_cop  UInt64
)
ENGINE = MergeTree
ORDER BY (programa, tipo, ciudad, ts);

-- Contratos públicos de SECOP II (datos.gov.co) para cruzar lo contratado con lo confirmado.
CREATE TABLE IF NOT EXISTS llego.contratos_secop
(
    id                 String,
    entidad            String,
    ciudad             LowCardinality(String),
    fecha              Date,
    modalidad          LowCardinality(String),
    objeto             String,
    valor              UInt64,
    para_comerciantes  Bool,
    url                String
)
ENGINE = ReplacingMergeTree
ORDER BY (ciudad, id);
