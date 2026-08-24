-- Admin Orders/Customers search (listAdminOrders/listCustomers, both use
-- Prisma `contains` + insensitive mode, i.e. ILIKE '%term%') can't use a
-- plain btree index — leading-wildcard substring matches force a sequential
-- scan regardless. pg_trgm + a GIN trigram index is what actually makes
-- ILIKE '%term%' fast. Not modeled in schema.prisma (Prisma's declarative
-- @@index doesn't have first-class GIN/trigram support here), so these are
-- unmanaged-by-datamodel indices, applied via raw SQL like the extension
-- itself has to be.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "Customer_email_trgm_idx" ON "Customer" USING GIN ("email" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Customer_name_trgm_idx" ON "Customer" USING GIN ("name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Order_orderNumber_trgm_idx" ON "Order" USING GIN ("orderNumber" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Order_customerName_trgm_idx" ON "Order" USING GIN ("customerName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Order_customerEmail_trgm_idx" ON "Order" USING GIN ("customerEmail" gin_trgm_ops);
