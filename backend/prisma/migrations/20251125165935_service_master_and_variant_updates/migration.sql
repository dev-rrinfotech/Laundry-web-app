/*
  Warnings:

  - You are about to drop the column `serviceMasterId` on the `variantmaster` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `variantmaster` DROP FOREIGN KEY `VariantMaster_serviceMasterId_fkey`;

-- DropIndex
DROP INDEX `VariantMaster_serviceMasterId_fkey` ON `variantmaster`;

-- AlterTable
ALTER TABLE `servicemaster` ADD COLUMN `originalSerial` INTEGER NULL;

-- AlterTable
ALTER TABLE `variantmaster` DROP COLUMN `serviceMasterId`,
    ADD COLUMN `serviceMasterAId` BIGINT NULL,
    ADD COLUMN `serviceMasterBId` BIGINT NULL,
    ADD COLUMN `variantId` BIGINT NULL;

-- CreateTable
CREATE TABLE `Variant` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `VariantMaster` ADD CONSTRAINT `VariantMaster_serviceMasterAId_fkey` FOREIGN KEY (`serviceMasterAId`) REFERENCES `ServiceMaster`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VariantMaster` ADD CONSTRAINT `VariantMaster_serviceMasterBId_fkey` FOREIGN KEY (`serviceMasterBId`) REFERENCES `ServiceMaster`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VariantMaster` ADD CONSTRAINT `VariantMaster_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `Variant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
