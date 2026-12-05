/*
  Warnings:

  - You are about to drop the column `documentId` on the `ClarificationQuery` table. All the data in the column will be lost.
  - Added the required column `anonymizationMap` to the `ClarificationQuery` table without a default value. This is not possible if the table is not empty.
  - Added the required column `conversationId` to the `ClarificationQuery` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ClarificationQuery" DROP CONSTRAINT "ClarificationQuery_documentId_fkey";

-- AlterTable
ALTER TABLE "ClarificationQuery" DROP COLUMN "documentId",
ADD COLUMN     "anonymizationMap" TEXT NOT NULL,
ADD COLUMN     "conversationId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "ClarificationQuery_conversationId_createdAt_idx" ON "ClarificationQuery"("conversationId", "createdAt");

-- AddForeignKey
ALTER TABLE "ClarificationQuery" ADD CONSTRAINT "ClarificationQuery_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
