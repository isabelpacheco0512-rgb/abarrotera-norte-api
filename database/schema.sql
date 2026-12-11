-- =============================================================
-- Abarrotera del Norte - Proyecto Integrador Etapa 3
-- Archivo: database/schema.sql
-- Crea las 5 tablas de la API REST en PostgreSQL.
-- OJO: al inicio borra las tablas si ya existen, así se puede
-- volver a correr cuantas veces haga falta (se pierden los datos).
-- =============================================================

DROP TABLE IF EXISTS detalle_pedido CASCADE;
DROP TABLE IF EXISTS pedidos CASCADE;
DROP TABLE IF EXISTS productos CASCADE;
DROP TABLE IF EXISTS categorias CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;

-- -------------------------------------------------------------
-- usuarios: personas que pueden iniciar sesión en la API.
-- La contraseña se guarda YA encriptada con bcrypt (la encripta
-- la API con bcryptjs antes de guardarla; un hash mide 60 caracteres).
-- -------------------------------------------------------------
CREATE TABLE usuarios (
    id         SERIAL       PRIMARY KEY,
    nombre     VARCHAR(100) NOT NULL,
    correo     VARCHAR(150) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL,
    creado_en  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------
-- categorias: limpieza, perecederos, lácteos, etc.
-- -------------------------------------------------------------
CREATE TABLE categorias (
    id           SERIAL       PRIMARY KEY,
    nombre       VARCHAR(100) NOT NULL UNIQUE,
    descripcion  TEXT
);

-- -------------------------------------------------------------
-- productos: catálogo con precio y existencias.
-- El CHECK de stock impide que el inventario quede en negativo.
-- No se puede borrar una categoría que todavía tenga productos.
-- -------------------------------------------------------------
CREATE TABLE productos (
    id            SERIAL         PRIMARY KEY,
    nombre        VARCHAR(150)   NOT NULL,
    descripcion   TEXT,
    precio        NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
    stock         INTEGER        NOT NULL DEFAULT 0 CHECK (stock >= 0),
    categoria_id  INTEGER        NOT NULL
                  REFERENCES categorias (id) ON DELETE RESTRICT
);

-- -------------------------------------------------------------
-- pedidos: encabezado del pedido de un usuario.
-- -------------------------------------------------------------
CREATE TABLE pedidos (
    id          SERIAL         PRIMARY KEY,
    usuario_id  INTEGER        NOT NULL
                REFERENCES usuarios (id) ON DELETE RESTRICT,
    fecha       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    estado      VARCHAR(20)    NOT NULL DEFAULT 'pendiente'
                CHECK (estado IN ('pendiente', 'despachado', 'cancelado')),
    total       NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total >= 0)
);

-- -------------------------------------------------------------
-- detalle_pedido: renglones (productos) de cada pedido.
-- precio_unitario guarda el precio del momento de la compra,
-- así el pedido no cambia aunque después suba el precio.
-- Si se borra un pedido, se borran sus renglones.
-- -------------------------------------------------------------
CREATE TABLE detalle_pedido (
    id               SERIAL         PRIMARY KEY,
    pedido_id        INTEGER        NOT NULL
                     REFERENCES pedidos (id) ON DELETE CASCADE,
    producto_id      INTEGER        NOT NULL
                     REFERENCES productos (id) ON DELETE RESTRICT,
    cantidad         INTEGER        NOT NULL CHECK (cantidad > 0),
    precio_unitario  NUMERIC(10, 2) NOT NULL CHECK (precio_unitario >= 0)
);

-- -------------------------------------------------------------
-- Índices en las llaves foráneas para que las búsquedas sean rápidas
-- (por ejemplo GET /api/v1/productos?categoria=id).
-- -------------------------------------------------------------
CREATE INDEX idx_productos_categoria ON productos (categoria_id);
CREATE INDEX idx_pedidos_usuario     ON pedidos (usuario_id);
CREATE INDEX idx_detalle_pedido      ON detalle_pedido (pedido_id);
CREATE INDEX idx_detalle_producto    ON detalle_pedido (producto_id);
