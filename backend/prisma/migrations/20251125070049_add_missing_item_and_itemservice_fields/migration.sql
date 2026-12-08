/*
  Warnings:

  - A unique constraint covering the columns `[itemId]` on the table `Item` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[serviceId]` on the table `ItemService` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `serviceId` to the `ItemService` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `item` ADD COLUMN `description` VARCHAR(191) NULL,
    ADD COLUMN `iconPath` VARCHAR(191) NULL,
    ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `itemId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `itemservice` ADD COLUMN `iconPath` VARCHAR(191) NULL,
    ADD COLUMN `key` VARCHAR(191) NULL,
    ADD COLUMN `name` VARCHAR(191) NULL,
    ADD COLUMN `price` DECIMAL(65, 30) NULL,
    ADD COLUMN `serviceId` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `servicemaster` ADD COLUMN `iconPath` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Item_itemId_key` ON `Item`(`itemId`);

-- CreateIndex
CREATE UNIQUE INDEX `ItemService_serviceId_key` ON `ItemService`(`serviceId`);
