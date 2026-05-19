-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin', 'asset_manager', 'pm', 'viewer');

-- CreateEnum
CREATE TYPE "CurrencyCode" AS ENUM ('JPY', 'USD', 'AUD', 'THB', 'EUR', 'SGD');

-- CreateEnum
CREATE TYPE "PropertyCategory" AS ENUM ('KUBUN_MANSION', 'ITTO_MANSION', 'KODATE', 'TENPO', 'JIMUSHO', 'HOTEL_CONDO', 'SHAIN_RYO');

-- CreateEnum
CREATE TYPE "PropertyLocation" AS ENUM ('DOMESTIC', 'OVERSEAS');

-- CreateEnum
CREATE TYPE "PropertyStatus" AS ENUM ('HOLDING', 'HAS_VACANCY', 'SOLD', 'RENOVATING', 'PURCHASE_PLANNED', 'UNDER_REVIEW', 'FOR_SALE');

-- CreateEnum
CREATE TYPE "PropertyStructure" AS ENUM ('RC', 'SRC', 'WOOD', 'STEEL', 'LIGHT_STEEL', 'OTHER');

-- CreateEnum
CREATE TYPE "RightsType" AS ENUM ('OWNERSHIP', 'SECTIONAL', 'LEASEHOLD', 'FIXED_TERM_LEASEHOLD');

-- CreateEnum
CREATE TYPE "ManagementType" AS ENUM ('SELF', 'OUTSOURCED', 'HOTEL', 'SUBLEASE');

-- CreateEnum
CREATE TYPE "LeaseStatus" AS ENUM ('ACTIVE', 'MOVE_OUT_PLANNED', 'MOVED_OUT', 'VACANT', 'NEGOTIATING', 'APPLIED', 'CONFIRMED', 'CORPORATE_HOUSING');

-- CreateEnum
CREATE TYPE "TenantType" AS ENUM ('INDIVIDUAL', 'CORPORATE');

-- CreateEnum
CREATE TYPE "RepairCategory" AS ENUM ('EQUIPMENT_REPAIR', 'EXTERIOR_ROOF', 'INTERIOR', 'EQUIPMENT_REPLACE', 'CLEANING', 'EMERGENCY', 'OTHER');

-- CreateEnum
CREATE TYPE "RepairStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('SALES_CONTRACT', 'REGISTRATION', 'LEASE_CONTRACT', 'REPAIR_REPORT', 'FINANCIAL_STATEMENT', 'INSURANCE_POLICY', 'INSPECTION_REPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('lease_expiry', 'rent_arrears', 'repair_due', 'inspection_due', 'loan_payment', 'insurance_renewal', 'invoice_missing', 'tax_due');

-- CreateEnum
CREATE TYPE "NotificationPriority" AS ENUM ('high', 'medium', 'low');

-- CreateEnum
CREATE TYPE "TaskPriority" AS ENUM ('high', 'medium', 'low');

-- CreateEnum
CREATE TYPE "RecruitingMedia" AS ENUM ('SUUMO', 'HOMES', 'AT_HOME', 'AGENT', 'OTHER');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'viewer',
    "department" TEXT,
    "lastLoginAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    "deletedAt" TIMESTAMPTZ(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "properties" (
    "id" TEXT NOT NULL,
    "buildingCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "roomNumber" TEXT,
    "category" "PropertyCategory" NOT NULL,
    "location" "PropertyLocation" NOT NULL,
    "status" "PropertyStatus" NOT NULL DEFAULT 'HOLDING',
    "country" TEXT NOT NULL DEFAULT '日本',
    "prefecture" TEXT,
    "address" TEXT,
    "structure" "PropertyStructure",
    "floorArea" DECIMAL(12,2),
    "landArea" DECIMAL(12,2),
    "totalUnits" INTEGER,
    "ownedUnits" INTEGER,
    "floors" INTEGER,
    "constructionDate" DATE,
    "rightsType" "RightsType",
    "managementType" "ManagementType",
    "managementCompany" TEXT,
    "personInCharge" TEXT,
    "acquisitionDate" DATE,
    "purchasePrice" DECIMAL(18,2),
    "acquisitionExpenses" DECIMAL(18,2),
    "acquisitionCostJpy" DECIMAL(18,2) NOT NULL,
    "sellerName" TEXT,
    "brokerageCompany" TEXT,
    "acquisitionMemo" TEXT,
    "localCurrency" "CurrencyCode" NOT NULL DEFAULT 'JPY',
    "exchangeRate" DECIMAL(18,6) NOT NULL DEFAULT 1,
    "acquisitionCostLocal" DECIMAL(18,2),
    "currentValuation" DECIMAL(18,2),
    "loanBalance" DECIMAL(18,2),
    "ownEquity" DECIMAL(18,2),
    "bookValue" DECIMAL(18,2),
    "bookValueDate" DATE,
    "depreciationYearly" DECIMAL(18,2),
    "annualPropertyTax" DECIMAL(18,2),
    "managementFeeMonthly" DECIMAL(18,2),
    "remarks" TEXT,
    "memo" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    "deletedAt" TIMESTAMPTZ(6),

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_acls" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "canView" BOOLEAN NOT NULL DEFAULT true,
    "canEdit" BOOLEAN NOT NULL DEFAULT false,
    "canDownload" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_acls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leases" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "tenantName" TEXT,
    "tenantType" "TenantType" NOT NULL DEFAULT 'INDIVIDUAL',
    "unit" TEXT,
    "floorArea" DECIMAL(12,2),
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "renewalNoticeDate" DATE,
    "monthlyRent" DECIMAL(18,2) NOT NULL,
    "commonAreaFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "managementTrustFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "securityDeposit" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "keyMoney" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "renewalFee" DECIMAL(18,2),
    "negotiatedRent" DECIMAL(18,2),
    "rentIncreaseAmount" DECIMAL(18,2),
    "rentIncreaseRate" DECIMAL(6,4),
    "guarantorCompany" TEXT,
    "tenantPhone" TEXT,
    "tenantEmail" TEXT,
    "status" "LeaseStatus" NOT NULL DEFAULT 'ACTIVE',
    "contractFileKey" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    "deletedAt" TIMESTAMPTZ(6),

    CONSTRAINT "leases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vacancies" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "unit" TEXT,
    "vacancyStartDate" DATE NOT NULL,
    "expectedEndDate" DATE,
    "offeringRent" DECIMAL(18,2) NOT NULL,
    "recruitingMedia" "RecruitingMedia"[],
    "previewCount" INTEGER NOT NULL DEFAULT 0,
    "applicationCount" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "vacancies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monthly_financials" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "rentalIncome" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "commonAreaFeeIncome" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "parkingIncome" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "keyMoneyIncome" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "renewalFeeIncome" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "otherIncome" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "managementFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "managementTrustFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "repairFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "insuranceFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "propertyTax" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "cityPlanningTax" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "hoaFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "waterUtility" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "cleaningFee" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "otherExpenses" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "loanRepayment" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "loanInterest" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "depreciationMonthly" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "daysInPeriod" INTEGER,
    "occupiedDays" INTEGER,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "monthly_financials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repairs" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "reportedDate" DATE NOT NULL,
    "completedDate" DATE,
    "category" "RepairCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "contractor" TEXT,
    "costEstimate" DECIMAL(18,2),
    "costActual" DECIMAL(18,2),
    "status" "RepairStatus" NOT NULL DEFAULT 'PLANNED',
    "warrantyExpiry" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "repairs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_documents" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "DocumentCategory" NOT NULL,
    "fileKey" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT,
    "uploadedById" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_tasks" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueDate" DATE,
    "priority" "TaskPriority" NOT NULL DEFAULT 'medium',
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "propertyId" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "dueDate" DATE,
    "priority" "NotificationPriority" NOT NULL DEFAULT 'medium',
    "read" BOOLEAN NOT NULL DEFAULT false,
    "actionUrl" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loans" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "lender" TEXT,
    "principal" DECIMAL(18,2) NOT NULL,
    "outstandingBalance" DECIMAL(18,2) NOT NULL,
    "interestRate" DECIMAL(8,6) NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "monthlyRepayment" DECIMAL(18,2) NOT NULL,
    "monthlyInterest" DECIMAL(18,2) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fx_rates" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "base" "CurrencyCode" NOT NULL,
    "quote" "CurrencyCode" NOT NULL,
    "rate" DECIMAL(18,6) NOT NULL,

    CONSTRAINT "fx_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "diff" JSONB,
    "at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "properties_status_idx" ON "properties"("status");

-- CreateIndex
CREATE INDEX "properties_category_idx" ON "properties"("category");

-- CreateIndex
CREATE INDEX "properties_location_idx" ON "properties"("location");

-- CreateIndex
CREATE UNIQUE INDEX "properties_buildingCode_roomNumber_key" ON "properties"("buildingCode", "roomNumber");

-- CreateIndex
CREATE UNIQUE INDEX "property_acls_propertyId_userId_key" ON "property_acls"("propertyId", "userId");

-- CreateIndex
CREATE INDEX "leases_propertyId_idx" ON "leases"("propertyId");

-- CreateIndex
CREATE INDEX "leases_status_idx" ON "leases"("status");

-- CreateIndex
CREATE INDEX "leases_endDate_idx" ON "leases"("endDate");

-- CreateIndex
CREATE INDEX "vacancies_propertyId_idx" ON "vacancies"("propertyId");

-- CreateIndex
CREATE INDEX "monthly_financials_year_month_idx" ON "monthly_financials"("year", "month");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_financials_propertyId_year_month_key" ON "monthly_financials"("propertyId", "year", "month");

-- CreateIndex
CREATE INDEX "repairs_propertyId_idx" ON "repairs"("propertyId");

-- CreateIndex
CREATE INDEX "repairs_status_idx" ON "repairs"("status");

-- CreateIndex
CREATE INDEX "property_documents_propertyId_idx" ON "property_documents"("propertyId");

-- CreateIndex
CREATE INDEX "property_tasks_propertyId_idx" ON "property_tasks"("propertyId");

-- CreateIndex
CREATE INDEX "notifications_type_idx" ON "notifications"("type");

-- CreateIndex
CREATE INDEX "notifications_read_idx" ON "notifications"("read");

-- CreateIndex
CREATE INDEX "loans_propertyId_idx" ON "loans"("propertyId");

-- CreateIndex
CREATE UNIQUE INDEX "fx_rates_date_base_quote_key" ON "fx_rates"("date", "base", "quote");

-- CreateIndex
CREATE INDEX "audit_log_entity_entityId_idx" ON "audit_log"("entity", "entityId");

-- CreateIndex
CREATE INDEX "audit_log_at_idx" ON "audit_log"("at");

-- AddForeignKey
ALTER TABLE "property_acls" ADD CONSTRAINT "property_acls_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_acls" ADD CONSTRAINT "property_acls_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vacancies" ADD CONSTRAINT "vacancies_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monthly_financials" ADD CONSTRAINT "monthly_financials_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_documents" ADD CONSTRAINT "property_documents_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_documents" ADD CONSTRAINT "property_documents_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_tasks" ADD CONSTRAINT "property_tasks_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loans" ADD CONSTRAINT "loans_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
