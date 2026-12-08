/*
  Warnings:

  - You are about to drop the column `defaultTaxPercent` on the `branchsettings` table. All the data in the column will be lost.
  - You are about to drop the column `notificationsEnabled` on the `branchsettings` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `branchsettings` DROP COLUMN `defaultTaxPercent`,
    DROP COLUMN `notificationsEnabled`,
    ADD COLUMN `cgstPercent` DOUBLE NOT NULL DEFAULT 0,
    ADD COLUMN `discountPercent` DOUBLE NOT NULL DEFAULT 0,
    ADD COLUMN `sgstPercent` DOUBLE NOT NULL DEFAULT 0;
