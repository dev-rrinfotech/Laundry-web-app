-- DropForeignKey
ALTER TABLE `itemservice` DROP FOREIGN KEY `fk_itemservice_branch`;

-- DropForeignKey
ALTER TABLE `itemservice` DROP FOREIGN KEY `fk_itemservice_item`;

-- DropForeignKey
ALTER TABLE `itemservice` DROP FOREIGN KEY `fk_itemservice_servicemaster`;

-- DropForeignKey
ALTER TABLE `itemservice` DROP FOREIGN KEY `fk_itemservice_store`;

-- DropForeignKey
ALTER TABLE `itemservice` DROP FOREIGN KEY `fk_itemservice_variant`;

-- DropIndex
DROP INDEX `fk_itemservice_variant` ON `itemservice`;

-- AlterTable
ALTER TABLE `itemservice` MODIFY `variantId` BIGINT NULL;

-- AddForeignKey
ALTER TABLE `ItemService` ADD CONSTRAINT `ItemService_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `VariantMaster`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ItemService` ADD CONSTRAINT `ItemService_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `Store`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ItemService` ADD CONSTRAINT `ItemService_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ItemService` ADD CONSTRAINT `ItemService_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `Item`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ItemService` ADD CONSTRAINT `ItemService_serviceMasterId_fkey` FOREIGN KEY (`serviceMasterId`) REFERENCES `ServiceMaster`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
