/*
  Warnings:

  - A unique constraint covering the columns `[phone]` on the table `Branch` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `branch` ADD COLUMN `email` VARCHAR(191) NULL,
    ADD COLUMN `gstNumber` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `store` ADD COLUMN `logo` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Branch_phone_key` ON `Branch`(`phone`);
