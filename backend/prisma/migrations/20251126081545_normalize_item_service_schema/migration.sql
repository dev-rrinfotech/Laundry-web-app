/*
  Warnings:

  - You are about to drop the column `serviceMasterAId` on the `variantmaster` table. All the data in the column will be lost.
  - You are about to drop the column `serviceMasterBId` on the `variantmaster` table. All the data in the column will be lost.
  - You are about to drop the column `variantId` on the `variantmaster` table. All the data in the column will be lost.
  - You are about to drop the `variant` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `item` DROP FOREIGN KEY `fk_item_branch`;

-- DropForeignKey
ALTER TABLE `item` DROP FOREIGN KEY `fk_item_store`;

-- DropForeignKey
ALTER TABLE `itemservice` DROP FOREIGN KEY `ItemService_variantId_fkey`;

-- DropForeignKey
ALTER TABLE `servicemaster` DROP FOREIGN KEY `fk_servicemaster_branch`;

-- DropForeignKey
ALTER TABLE `variantmaster` DROP FOREIGN KEY `VariantMaster_serviceMasterAId_fkey`;

-- DropForeignKey
ALTER TABLE `variantmaster` DROP FOREIGN KEY `VariantMaster_serviceMasterBId_fkey`;

-- DropForeignKey
ALTER TABLE `variantmaster` DROP FOREIGN KEY `VariantMaster_variantId_fkey`;

-- DropForeignKey
ALTER TABLE `variantmaster` DROP FOREIGN KEY `fk_variantmaster_branch`;

-- DropIndex
DROP INDEX `ItemService_variantId_fkey` ON `itemservice`;

-- DropIndex
DROP INDEX `VariantMaster_serviceMasterAId_fkey` ON `variantmaster`;

-- DropIndex
DROP INDEX `VariantMaster_serviceMasterBId_fkey` ON `variantmaster`;

-- DropIndex
DROP INDEX `VariantMaster_variantId_fkey` ON `variantmaster`;

-- AlterTable
ALTER TABLE `variantmaster` DROP COLUMN `serviceMasterAId`,
    DROP COLUMN `serviceMasterBId`,
    DROP COLUMN `variantId`;

-- DropTable
DROP TABLE `variant`;

-- CreateTable
CREATE TABLE `_ServiceMasterVariant` (
    `A` BIGINT NOT NULL,
    `B` BIGINT NOT NULL,

    UNIQUE INDEX `_ServiceMasterVariant_AB_unique`(`A`, `B`),
    INDEX `_ServiceMasterVariant_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Item` ADD CONSTRAINT `Item_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `Store`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Item` ADD CONSTRAINT `Item_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServiceMaster` ADD CONSTRAINT `ServiceMaster_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VariantMaster` ADD CONSTRAINT `VariantMaster_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ItemService` ADD CONSTRAINT `ItemService_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `VariantMaster`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_ServiceMasterVariant` ADD CONSTRAINT `_ServiceMasterVariant_A_fkey` FOREIGN KEY (`A`) REFERENCES `ServiceMaster`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_ServiceMasterVariant` ADD CONSTRAINT `_ServiceMasterVariant_B_fkey` FOREIGN KEY (`B`) REFERENCES `VariantMaster`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
