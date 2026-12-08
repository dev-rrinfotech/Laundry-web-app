/*
  Warnings:

  - A unique constraint covering the columns `[employeeId]` on the table `AdminProfile` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[employeeId]` on the table `DriverProfile` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `adminprofile` ADD COLUMN `employeeId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `driverprofile` ADD COLUMN `employeeId` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `AdminProfile_employeeId_key` ON `AdminProfile`(`employeeId`);

-- CreateIndex
CREATE UNIQUE INDEX `DriverProfile_employeeId_key` ON `DriverProfile`(`employeeId`);
