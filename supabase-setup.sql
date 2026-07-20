-- Tablas de MascoMida para Supabase (PostgreSQL)

CREATE TABLE IF NOT EXISTS "Product" (
    "id" SERIAL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "category" TEXT NOT NULL,
    "animalType" TEXT NOT NULL,
    "weight" TEXT,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "imageUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "Order" (
    "id" SERIAL PRIMARY KEY,
    "customerName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "notes" TEXT,
    "total" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendiente',
    "paymentMethod" TEXT NOT NULL,
    "paymentStatus" TEXT NOT NULL DEFAULT 'pendiente',
    "mpPaymentId" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "OrderItem" (
    "id" SERIAL PRIMARY KEY,
    "orderId" INTEGER NOT NULL REFERENCES "Order"("id"),
    "productId" INTEGER NOT NULL REFERENCES "Product"("id"),
    "quantity" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS "Admin" (
    "id" SERIAL PRIMARY KEY,
    "email" TEXT NOT NULL UNIQUE,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla interna de Prisma para rastrear migraciones
CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY,
    "checksum" VARCHAR(64) NOT NULL,
    "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL,
    "logs" TEXT,
    "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "applied_steps_count" INTEGER NOT NULL DEFAULT 0
);

INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "applied_steps_count")
VALUES (
    gen_random_uuid()::text,
    'postgresql_manual_init',
    NOW(),
    '20260720193152_init',
    1
) ON CONFLICT DO NOTHING;

-- Usuario admin (contraseña: admin123)
INSERT INTO "Admin" ("email", "passwordHash")
VALUES ('admin@mascomida.com', '$2b$10$Elp1bTxhkkNvo0ZO0zlnquzSWahsw1JsUgA5pMIpLY7/Zk9TW6Pxm')
ON CONFLICT ("email") DO NOTHING;

-- Productos de ejemplo
INSERT INTO "Product" ("name", "description", "price", "category", "animalType", "weight", "stock") VALUES
('Royal Canin Adult', 'Alimento completo para perros adultos de razas medianas. Fórmula equilibrada con proteínas y vitaminas.', 18500, 'seco', 'perro', '15kg', 20),
('Royal Canin Kitten', 'Alimento especial para gatitos en crecimiento. Rico en DHA para el desarrollo cerebral.', 12000, 'seco', 'gato', '4kg', 15),
('Pedigree Adulto Carne', 'Alimento húmedo en lata con carne y vegetales. Ideal como complemento o comida principal.', 1200, 'humedo', 'perro', '400g', 50),
('Whiskas Atún en salsa', 'Sobre de alimento húmedo con atún en salsa para gatos adultos.', 850, 'humedo', 'gato', '85g x 4', 40),
('Hueso de cuero natural', 'Snack natural para perros. Ayuda a la higiene dental y mantiene al perro entretenido.', 1500, 'snack', 'perro', 'Unidad', 30),
('Dreamies Salmón', 'Premios irresistibles para gatos con relleno cremoso de salmón. 100%% irresistibles.', 980, 'snack', 'gato', '60g', 25),
('Proplan Sensitive', 'Alimento seco para perros con estómago sensible. Con salmón como fuente de proteína.', 22000, 'seco', 'perro', '15kg', 10),
('Hill''s Science Diet Adulto', 'Nutrición científicamente probada para gatos adultos sanos. Promueve la salud digestiva.', 15000, 'seco', 'gato', '7kg', 12);
