-- AlterTable
ALTER TABLE `branchsettings` ADD COLUMN `autoDownloadReceipt` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `autoPrintReceipt` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `invoiceLayout` VARCHAR(191) NOT NULL DEFAULT 'A4',
    ADD COLUMN `receiptEnabled` BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE `customer` ADD COLUMN `gstNumber` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `payment` MODIFY `status` ENUM('CREDIT', 'PENDING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE `store` ADD COLUMN `gstNumber` VARCHAR(191) NULL;
