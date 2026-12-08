-- AlterTable
ALTER TABLE `invoice` ADD COLUMN `discountAmount` DOUBLE NULL,
    ADD COLUMN `discountType` VARCHAR(191) NULL,
    ADD COLUMN `discountValue` DOUBLE NULL;
