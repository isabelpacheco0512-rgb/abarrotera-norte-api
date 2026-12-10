-- =============================================================
-- Abarrotera del Norte - Proyecto Integrador Etapa 3
-- Archivo: database/seed.sql
-- Datos de ejemplo. Correr DESPUÉS de schema.sql.
-- =============================================================

-- -------------------------------------------------------------
-- Usuario de prueba para el login
--   correo:     admin@abarroteranorte.com
--   contraseña: Abarrotera2026
-- El password ya va encriptado con bcrypt (10 rondas), así que
-- bcrypt.compare('Abarrotera2026', hash) en la API da true.
-- -------------------------------------------------------------
INSERT INTO usuarios (nombre, correo, password) VALUES
('Administrador Abarrotera', 'admin@abarroteranorte.com',
 '$2a$10$mVCjdGVP2xEqOTI5SmAoo.gPd3HK4u87IA0ZfiZBNkrQucaUrBsuy')
ON CONFLICT (correo) DO NOTHING;

-- -------------------------------------------------------------
-- Las 6 categorías de la empresa
-- -------------------------------------------------------------
INSERT INTO categorias (nombre, descripcion) VALUES
('Limpieza',            'Productos para la limpieza del hogar'),
('Perecederos',         'Frutas, verduras, carnes y pan de consumo rápido'),
('Lácteos',             'Leche, quesos, yogur y derivados'),
('Refrescos y bebidas', 'Refrescos, jugos y agua embotellada'),
('Enlatados',           'Conservas y alimentos en lata'),
('Botanas',             'Papas, cacahuates, galletas y dulces')
ON CONFLICT (nombre) DO NOTHING;

-- -------------------------------------------------------------
-- Productos de ejemplo (3 por categoría).
-- La categoría se busca por nombre, así no dependemos del número de id.
-- -------------------------------------------------------------
INSERT INTO productos (nombre, descripcion, precio, stock, categoria_id)
SELECT p.nombre, p.descripcion, p.precio, p.stock, c.id
FROM (VALUES
    ('Detergente en polvo 1 kg',  'Detergente para ropa',              42.50, 60, 'Limpieza'),
    ('Cloro 1 L',                 'Blanqueador desinfectante',         18.90, 80, 'Limpieza'),
    ('Jabón de trastes 750 ml',   'Lavatrastes líquido aroma limón',   34.00, 45, 'Limpieza'),

    ('Plátano por kg',            'Plátano tabasco',                   24.00, 50, 'Perecederos'),
    ('Jitomate por kg',           'Jitomate saladet',                  32.00, 40, 'Perecederos'),
    ('Pan de caja grande',        'Pan blanco de caja 680 g',          49.00, 30, 'Perecederos'),

    ('Leche entera 1 L',          'Leche de vaca pasteurizada',        28.50, 100, 'Lácteos'),
    ('Queso panela 400 g',        'Queso fresco tipo panela',          65.00, 25, 'Lácteos'),
    ('Yogur natural 1 kg',        'Yogur natural sin azúcar',          45.00, 35, 'Lácteos'),

    ('Refresco de cola 2 L',      'Refresco sabor cola',               38.00, 70, 'Refrescos y bebidas'),
    ('Agua natural 1.5 L',        'Agua purificada embotellada',       15.00, 120, 'Refrescos y bebidas'),
    ('Jugo de naranja 1 L',       'Jugo de naranja en caja',           29.90, 40, 'Refrescos y bebidas'),

    ('Atún en agua 140 g',        'Atún aleta amarilla en agua',       22.50, 90, 'Enlatados'),
    ('Frijoles refritos 430 g',   'Frijoles bayos refritos',           21.00, 60, 'Enlatados'),
    ('Chiles jalapeños 220 g',    'Chiles jalapeños en escabeche',     18.50, 55, 'Enlatados'),

    ('Papas fritas 170 g',        'Papas fritas sabor sal',            39.00, 50, 'Botanas'),
    ('Cacahuates japoneses 200 g','Cacahuates con cubierta crujiente', 27.00, 40, 'Botanas'),
    ('Galletas de chocolate',     'Paquete de galletas rellenas',      24.50, 65, 'Botanas')
) AS p (nombre, descripcion, precio, stock, categoria)
JOIN categorias c ON c.nombre = p.categoria;
