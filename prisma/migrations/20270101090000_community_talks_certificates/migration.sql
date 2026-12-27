-- Certificates get a running number. Older ones are counted in the order they were issued.
CREATE SEQUENCE "Certificate_number_seq" AS INTEGER;
ALTER TABLE "Certificate" ADD COLUMN "number" INTEGER, ADD COLUMN "data" JSONB, ADD COLUMN "revokedAt" TIMESTAMPTZ(3);
UPDATE "Certificate" c SET "number" = o.n FROM (SELECT code, ROW_NUMBER() OVER (ORDER BY "issuedAt", code)::int AS n FROM "Certificate") o WHERE o.code = c.code;
SELECT setval('"Certificate_number_seq"', GREATEST(1, (SELECT COALESCE(MAX("number"), 0) FROM "Certificate")), EXISTS (SELECT 1 FROM "Certificate"));
ALTER TABLE "Certificate" ALTER COLUMN "number" SET DEFAULT nextval('"Certificate_number_seq"'), ALTER COLUMN "number" SET NOT NULL;
ALTER SEQUENCE "Certificate_number_seq" OWNED BY "Certificate"."number";
CREATE UNIQUE INDEX "Certificate_number_key" ON "Certificate"("number");
CREATE INDEX "Certificate_issuedAt_idx" ON "Certificate"("issuedAt");

CREATE TABLE "Talk" (
    "slug" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "Talk_pkey" PRIMARY KEY ("slug")
);
