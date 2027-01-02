-- Visits, leads, and security events. No visitor address is stored: a visitor is a code that changes every day.
ALTER TABLE "User" ADD COLUMN "origin" JSONB, ADD COLUMN "pricingAt" TIMESTAMPTZ(3), ADD COLUMN "leadStage" TEXT NOT NULL DEFAULT 'new';

CREATE TABLE "Visit" (
    "day" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "medium" TEXT NOT NULL DEFAULT '',
    "campaign" TEXT NOT NULL DEFAULT '',
    "landing" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 1,
    "tried" BOOLEAN NOT NULL DEFAULT false,
    "pricing" BOOLEAN NOT NULL DEFAULT false,
    "member" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Visit_pkey" PRIMARY KEY ("day", "visitor")
);

CREATE TABLE "PageDay" (
    "day" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "PageDay_pkey" PRIMARY KEY ("day", "path")
);

CREATE TABLE "SecurityEvent" (
    "id" TEXT NOT NULL,
    "hour" TIMESTAMPTZ(3) NOT NULL,
    "kind" TEXT NOT NULL,
    "who" TEXT NOT NULL,
    "target" TEXT NOT NULL DEFAULT '',
    "net" TEXT NOT NULL DEFAULT '',
    "device" TEXT NOT NULL DEFAULT '',
    "hits" INTEGER NOT NULL DEFAULT 1,
    "lastAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SecurityEvent_hour_kind_who_target_key" ON "SecurityEvent"("hour", "kind", "who", "target");
CREATE INDEX "SecurityEvent_lastAt_idx" ON "SecurityEvent"("lastAt");
