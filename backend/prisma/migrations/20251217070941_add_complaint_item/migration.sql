/*
  Warnings:

  - You are about to drop the column `notes` on the `complaint` table. All the data in the column will be lost.
  - You are about to drop the column `reason` on the `complaint` table. All the data in the column will be lost.
  - You are about to alter the column `status` on the `complaint` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Enum(EnumId(4))`.
  - A unique constraint covering the columns `[complaintCode]` on the table `Complaint` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `branchId` to the `Complaint` table without a default value. This is not possible if the table is not empty.
  - Added the required column `description` to the `Complaint` table without a default value. This is not possible if the table is not empty.
  - Added the required column `priority` to the `Complaint` table without a default value. This is not possible if the table is not empty.
  - Added the required column `scope` to the `Complaint` table without a default value. This is not possible if the table is not empty.
  - Added the required column `storeId` to the `Complaint` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `Complaint` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `complaint` DROP COLUMN `notes`,
    DROP COLUMN `reason`,
    ADD COLUMN `branchId` BIGINT NOT NULL,
    ADD COLUMN `customerId` BIGINT NULL,
    ADD COLUMN `description` VARCHAR(191) NOT NULL,
    ADD COLUMN `priority` ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL,
    ADD COLUMN `resolvedAt` DATETIME(3) NULL,
    ADD COLUMN `scope` ENUM('ORDER', 'ITEM') NOT NULL,
    ADD COLUMN `storeId` BIGINT NOT NULL,
    ADD COLUMN `type` VARCHAR(191) NOT NULL,
    MODIFY `status` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') NOT NULL DEFAULT 'OPEN';

-- CreateTable
CREATE TABLE `ComplaintItem` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `complaintId` BIGINT NOT NULL,
    `orderItemId` BIGINT NOT NULL,
    `affectedQty` INTEGER NOT NULL,

    INDEX `ComplaintItem_complaintId_idx`(`complaintId`),
    INDEX `ComplaintItem_orderItemId_idx`(`orderItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Complaint_complaintCode_key` ON `Complaint`(`complaintCode`);

-- CreateIndex
CREATE INDEX `Complaint_orderId_idx` ON `Complaint`(`orderId`);

-- CreateIndex
CREATE INDEX `Complaint_storeId_branchId_idx` ON `Complaint`(`storeId`, `branchId`);

-- AddForeignKey
ALTER TABLE `Complaint` ADD CONSTRAINT `Complaint_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Complaint` ADD CONSTRAINT `Complaint_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ComplaintItem` ADD CONSTRAINT `ComplaintItem_complaintId_fkey` FOREIGN KEY (`complaintId`) REFERENCES `Complaint`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ComplaintItem` ADD CONSTRAINT `ComplaintItem_orderItemId_fkey` FOREIGN KEY (`orderItemId`) REFERENCES `OrderItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
