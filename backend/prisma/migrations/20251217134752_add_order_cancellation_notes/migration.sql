/*
  Warnings:

  - You are about to alter the column `notes` on the `orderlog` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Json`.

*/
-- AlterTable
ALTER TABLE `orderlog` MODIFY `notes` JSON NULL;
