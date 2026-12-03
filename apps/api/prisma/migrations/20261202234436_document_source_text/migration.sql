/*
  Warnings:

  - Added the required column `anonymizedSourceText` to the `Document` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "anonymizedSourceText" TEXT NOT NULL;
