-- AlterTable
ALTER TABLE "User" ADD COLUMN     "about" JSONB,
ADD COLUMN     "festive" BOOLEAN,
ADD COLUMN     "ownerNote" TEXT NOT NULL DEFAULT '';
