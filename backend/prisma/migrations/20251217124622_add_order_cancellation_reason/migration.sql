-- AlterTable
ALTER TABLE `order` ADD COLUMN `cancellationNotes` VARCHAR(191) NULL,
    ADD COLUMN `cancellationReason` VARCHAR(191) NULL,
    ADD COLUMN `cancelledById` BIGINT NULL;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_cancelledById_fkey` FOREIGN KEY (`cancelledById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
