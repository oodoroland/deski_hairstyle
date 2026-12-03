-- CreateEnum
CREATE TYPE "ProductLook" AS ENUM ('EVERYDAY', 'OCCASION', 'GLUELESS');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "looks" "ProductLook"[] NOT NULL DEFAULT ARRAY[]::"ProductLook"[];
