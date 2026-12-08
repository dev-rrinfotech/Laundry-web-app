-- AlterTable
ALTER TABLE `branchsettings` ADD COLUMN `autoDownloadInvoice` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `autoPrintInvoice` BOOLEAN NOT NULL DEFAULT false;
