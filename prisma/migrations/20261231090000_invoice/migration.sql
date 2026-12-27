ALTER TABLE "Order"
  ADD COLUMN "number" SERIAL NOT NULL,
  ADD COLUMN "buyerName" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "buyerEmail" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'id',
  ADD COLUMN "method" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "reason" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "note" TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX "Order_number_key" ON "Order"("number");
UPDATE "Order" o SET "buyerName" = u.name, "buyerEmail" = u.email FROM "User" u WHERE u.id = o."userId";

CREATE TABLE "OrderEvent" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "detail" TEXT NOT NULL DEFAULT '',
  "by" TEXT NOT NULL DEFAULT '',
  "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "OrderEvent_orderId_at_idx" ON "OrderEvent"("orderId", "at");
ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Orders from before invoices get the history that is known.
INSERT INTO "OrderEvent" ("id", "orderId", "kind", "at") SELECT 'created-' || id, id, 'created', "createdAt" FROM "Order";
INSERT INTO "OrderEvent" ("id", "orderId", "kind", "by", "at") SELECT 'decided-' || o.id, o.id, CASE o.status WHEN 'PAID' THEN 'paid' ELSE 'rejected' END, COALESCE(u.name, ''), o."decidedAt" FROM "Order" o LEFT JOIN "User" u ON u.id = o."decidedById" WHERE o."decidedAt" IS NOT NULL;
