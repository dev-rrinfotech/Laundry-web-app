/*
  Warnings:

  - You are about to drop the column `assignedOrders` on the `driverprofile` table. All the data in the column will be lost.
  - You are about to alter the column `total` on the `order` table. The data in that column could be lost. The data in that column will be cast from `Decimal(10,2)` to `Decimal(65,30)`.
  - You are about to alter the column `price` on the `orderitem` table. The data in that column could be lost. The data in that column will be cast from `Decimal(10,2)` to `Decimal(65,30)`.
  - You are about to drop the column `assignedOrders` on the `staffprofile` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `adminprofile` DROP FOREIGN KEY `fk_adminprofile_user`;

-- DropForeignKey
ALTER TABLE `branch` DROP FOREIGN KEY `fk_branch_store`;

-- DropForeignKey
ALTER TABLE `driverprofile` DROP FOREIGN KEY `fk_driverprofile_user`;

-- DropForeignKey
ALTER TABLE `order` DROP FOREIGN KEY `fk_order_branch`;

-- DropForeignKey
ALTER TABLE `order` DROP FOREIGN KEY `fk_order_customer`;

-- DropForeignKey
ALTER TABLE `order` DROP FOREIGN KEY `fk_order_driver`;

-- DropForeignKey
ALTER TABLE `order` DROP FOREIGN KEY `fk_order_staff`;

-- DropForeignKey
ALTER TABLE `orderlog` DROP FOREIGN KEY `fk_orderlog_order`;

-- DropForeignKey
ALTER TABLE `staffprofile` DROP FOREIGN KEY `fk_staffprofile_user`;

-- DropForeignKey
ALTER TABLE `user` DROP FOREIGN KEY `fk_user_branch`;

-- AlterTable
ALTER TABLE `driverprofile` DROP COLUMN `assignedOrders`;

-- AlterTable
ALTER TABLE `order` MODIFY `total` DECIMAL(65, 30) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `orderitem` MODIFY `price` DECIMAL(65, 30) NOT NULL;

-- AlterTable
ALTER TABLE `staffprofile` DROP COLUMN `assignedOrders`;

-- AddForeignKey
ALTER TABLE `Branch` ADD CONSTRAINT `Branch_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `Store`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StaffProfile` ADD CONSTRAINT `StaffProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DriverProfile` ADD CONSTRAINT `DriverProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdminProfile` ADD CONSTRAINT `AdminProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_branchId_fkey` FOREIGN KEY (`branchId`) REFERENCES `Branch`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_staffId_fkey` FOREIGN KEY (`staffId`) REFERENCES `StaffProfile`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_driverId_fkey` FOREIGN KEY (`driverId`) REFERENCES `DriverProfile`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderLog` ADD CONSTRAINT `OrderLog_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
