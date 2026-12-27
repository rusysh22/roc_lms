-- AlterTable
ALTER TABLE "User" ADD COLUMN "premiumUntil" TIMESTAMPTZ(3), ADD COLUMN "byLicense" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "period" TEXT NOT NULL DEFAULT 'once';

-- CreateTable
CREATE TABLE "License" (
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3),
    "graceDays" INTEGER NOT NULL DEFAULT 0,
    "checkedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "License_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "License_key_idx" ON "License"("key");

-- AddForeignKey
ALTER TABLE "License" ADD CONSTRAINT "License_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
