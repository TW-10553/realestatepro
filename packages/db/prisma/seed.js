"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Seed data: 22 properties from the source spreadsheet.
 *
 * Money values are JPY. The sheet's Indian-style comma grouping
 * (e.g. "9,93,00,000") has been converted to plain integers
 * (¥99,300,000). Property names retain the original 棟NO codes.
 *
 * Book values are dated 2025-07-31 per the source column header.
 * Current-month MonthlyFinancial rows are written for 2026-05 so
 * yield endpoints have data to read against today (2026-05-18).
 */
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const SHEET_DATE = new Date('2025-07-31');
const SEED_YEAR = 2026;
const SEED_MONTH = 5;
const rows = [
    { buildingCode: 'a', roomNumber: '1106', acquisitionCostJpy: 99_300_000, annualNetIncome: 4_297_223, monthlyRent: 458_000, managementTrustFee: 9_160, managementFeeMonthly: 74_390, annualPropertyTax: 196_177, securityDeposit: 458_000, leaseStart: '2025-02-08', leaseEnd: '2027-02-07', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 88_141_231, notes: null },
    { buildingCode: 'sd', roomNumber: '1508', acquisitionCostJpy: 83_200_000, annualNetIncome: 4_102_943, monthlyRent: 448_000, managementTrustFee: 8_960, managementFeeMonthly: 77_250, annualPropertyTax: 238_537, securityDeposit: 448_000, leaseStart: '2024-10-05', leaseEnd: '2026-10-04', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 74_237_799, notes: null },
    { buildingCode: 'sd', roomNumber: '1302', acquisitionCostJpy: 81_600_000, annualNetIncome: 3_901_271, monthlyRent: 400_000, managementTrustFee: 8_000, managementFeeMonthly: 47_020, annualPropertyTax: 238_489, securityDeposit: 800_000, leaseStart: '2024-12-26', leaseEnd: '2026-12-25', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 72_828_230, notes: null },
    { buildingCode: 'sew', roomNumber: '1431', acquisitionCostJpy: 46_080_000, annualNetIncome: 1_877_539, monthlyRent: 193_382, managementTrustFee: 3_868, managementFeeMonthly: 27_020, annualPropertyTax: 72_393, securityDeposit: 175_000, leaseStart: '2024-07-19', leaseEnd: '2026-07-18', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 43_841_004, notes: null },
    { buildingCode: 'ww', roomNumber: '1408', acquisitionCostJpy: 66_000_000, annualNetIncome: 2_405_392, monthlyRent: 235_000, managementTrustFee: 4_700, managementFeeMonthly: 22_380, annualPropertyTax: 89_648, securityDeposit: null, leaseStart: '2025-11-27', leaseEnd: '2027-11-26', negotiatedRent: 235_000, rentIncrease: 235_000, rentIncreaseRate: 1.0, leaseStatus: client_1.LeaseStatus.APPLIED, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 0, notes: '※2025年8月（簿価基準日）取得' },
    { buildingCode: 'wwe', roomNumber: '1331', acquisitionCostJpy: 45_980_000, annualNetIncome: 1_863_427, monthlyRent: 192_182, managementTrustFee: 3_844, managementFeeMonthly: 27_020, annualPropertyTax: 72_393, securityDeposit: null, leaseStart: '2024-07-21', leaseEnd: '2026-07-20', negotiatedRent: 197_182, rentIncrease: 5_000, rentIncreaseRate: 0.025, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 43_752_763, notes: null },
    { buildingCode: 'rfgg', roomNumber: '1223', acquisitionCostJpy: 55_080_000, annualNetIncome: 1_451_512, monthlyRent: 159_000, managementTrustFee: 0, managementFeeMonthly: 30_570, annualPropertyTax: 89_648, securityDeposit: null, leaseStart: '2024-10-01', leaseEnd: '2030-09-30', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.CORPORATE_HOUSING, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 52_381_228, notes: '社宅' },
    { buildingCode: 'dg', roomNumber: '1217', acquisitionCostJpy: 56_480_000, annualNetIncome: 2_203_624, monthlyRent: 226_200, managementTrustFee: 4_524, managementFeeMonthly: 30_570, annualPropertyTax: 89_648, securityDeposit: 216_000, leaseStart: '2024-07-20', leaseEnd: '2026-07-19', negotiatedRent: 232_000, rentIncrease: 5_800, rentIncreaseRate: 0.025, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 53_616_583, notes: '※4月1日より新賃料' },
    { buildingCode: 'ghh', roomNumber: '1123', acquisitionCostJpy: 54_980_000, annualNetIncome: 2_189_512, monthlyRent: 225_000, managementTrustFee: 4_500, managementFeeMonthly: 30_570, annualPropertyTax: 89_648, securityDeposit: null, leaseStart: '2024-12-15', leaseEnd: '2026-12-14', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 52_292_990, notes: null },
    { buildingCode: 'ghr', roomNumber: '817', acquisitionCostJpy: 55_780_000, annualNetIncome: 2_250_452, monthlyRent: 230_182, managementTrustFee: 4_604, managementFeeMonthly: 30_570, annualPropertyTax: 89_648, securityDeposit: 212_000, leaseStart: '2024-07-20', leaseEnd: '2026-07-19', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 52_998_906, notes: null },
    { buildingCode: 'rgg', roomNumber: '723', acquisitionCostJpy: 54_580_000, annualNetIncome: 2_313_580, monthlyRent: 235_550, managementTrustFee: 4_711, managementFeeMonthly: 30_570, annualPropertyTax: 89_648, securityDeposit: null, leaseStart: '2025-02-01', leaseEnd: '2027-01-31', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 51_940_033, notes: null },
    { buildingCode: 'rgg', roomNumber: '1106', acquisitionCostJpy: 68_000_000, annualNetIncome: 2_567_365, monthlyRent: 275_000, managementTrustFee: 5_500, managementFeeMonthly: 40_710, annualPropertyTax: 178_115, securityDeposit: 275_000, leaseStart: '2024-12-24', leaseEnd: '2026-12-23', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 69_037_995, notes: null },
    { buildingCode: 'fg', roomNumber: '1213', acquisitionCostJpy: 61_000_000, annualNetIncome: 1_887_649, monthlyRent: 193_000, managementTrustFee: 3_860, managementFeeMonthly: 24_052, annualPropertyTax: 93_407, securityDeposit: 356_000, leaseStart: '2024-06-10', leaseEnd: '2026-06-09', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 62_084_589, notes: null },
    { buildingCode: 'gtg', roomNumber: '719', acquisitionCostJpy: 118_000_000, annualNetIncome: 1_717_693, monthlyRent: 197_000, managementTrustFee: 0, managementFeeMonthly: 40_132, annualPropertyTax: 164_723, securityDeposit: null, leaseStart: '2025-01-01', leaseEnd: '2025-12-31', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.CORPORATE_HOUSING, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 120_929_605, notes: '社宅' },
    { buildingCode: 'rgt', roomNumber: '2318', acquisitionCostJpy: 110_000_000, annualNetIncome: 2_787_224, monthlyRent: 275_000, managementTrustFee: 0, managementFeeMonthly: 31_972, annualPropertyTax: 129_112, securityDeposit: null, leaseStart: '2025-09-01', leaseEnd: '2027-08-31', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.CORPORATE_HOUSING, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 113_279_899, notes: '社宅 / ※2025年7月以降' },
    { buildingCode: 'rgt', roomNumber: '807', acquisitionCostJpy: 179_000_000, annualNetIncome: 4_014_756, monthlyRent: 400_000, managementTrustFee: 8_000, managementFeeMonthly: 41_320, annualPropertyTax: 193_404, securityDeposit: 400_000, leaseStart: '2024-08-16', leaseEnd: '2026-08-15', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 181_753_386, notes: null },
    { buildingCode: 'rg', roomNumber: '404', acquisitionCostJpy: 120_000_000, annualNetIncome: 2_587_989, monthlyRent: 260_000, managementTrustFee: 5_200, managementFeeMonthly: 24_580, annualPropertyTax: 174_651, securityDeposit: 490_000, leaseStart: '2024-02-15', leaseEnd: '2026-02-14', negotiatedRent: 280_000, rentIncrease: 20_000, rentIncreaseRate: 0.071, leaseStatus: client_1.LeaseStatus.NEGOTIATING, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 116_315_760, notes: '※交渉難航中' },
    { buildingCode: 'rd', roomNumber: '1404', acquisitionCostJpy: 110_000_000, annualNetIncome: 2_699_043, monthlyRent: 275_000, managementTrustFee: 5_500, managementFeeMonthly: 30_318, annualPropertyTax: 171_141, securityDeposit: 540_000, leaseStart: '2023-11-16', leaseEnd: '2025-11-15', negotiatedRent: 300_000, rentIncrease: 25_000, rentIncreaseRate: 0.083, leaseStatus: client_1.LeaseStatus.NEGOTIATING, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 109_432_735, notes: '※交渉難航中' },
    { buildingCode: 'rg', roomNumber: '801', acquisitionCostJpy: 150_000_000, annualNetIncome: 3_468_144, monthlyRent: 350_000, managementTrustFee: 0, managementFeeMonthly: 45_568, annualPropertyTax: 185_040, securityDeposit: 340_000, leaseStart: '2026-03-19', leaseEnd: '2028-03-18', negotiatedRent: 350_000, rentIncrease: 0, rentIncreaseRate: 0, leaseStatus: client_1.LeaseStatus.CONFIRMED, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 0, notes: '2026年1月23日新契約' },
    { buildingCode: 'rnn', roomNumber: '501', acquisitionCostJpy: 152_000_000, annualNetIncome: 6_067_331, monthlyRent: 600_000, managementTrustFee: 0, managementFeeMonthly: 83_551, annualPropertyTax: 130_057, securityDeposit: 600_000, leaseStart: '2025-08-15', leaseEnd: '2027-08-14', negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: client_1.LeaseStatus.ACTIVE, propertyStatus: client_1.PropertyStatus.HOLDING, bookValue: 102_648_042, notes: '※利回り物件' },
    { buildingCode: 'rg', roomNumber: '509', acquisitionCostJpy: 160_000_000, annualNetIncome: null, monthlyRent: null, managementTrustFee: 0, managementFeeMonthly: 72_070, annualPropertyTax: 235_137, securityDeposit: null, leaseStart: null, leaseEnd: null, negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: null, propertyStatus: client_1.PropertyStatus.FOR_SALE, bookValue: 62_450_821, notes: '※室内リフォーム実施のうえ、200,000,000円以上で売却。想定利益: 約1,750万円' },
    { buildingCode: 'rg', roomNumber: '601', acquisitionCostJpy: 1_250_000_000, annualNetIncome: null, monthlyRent: null, managementTrustFee: 0, managementFeeMonthly: 338_400, annualPropertyTax: 1_180_972, securityDeposit: null, leaseStart: null, leaseEnd: null, negotiatedRent: null, rentIncrease: null, rentIncreaseRate: null, leaseStatus: null, propertyStatus: client_1.PropertyStatus.FOR_SALE, bookValue: 1_000_000_000, notes: '現況にて、1,500,000,000円以上で売却。想定利益: 約1,750万円' },
];
async function main() {
    console.log('🌱 Seeding…');
    // Default admin so the system has an authenticated user
    await prisma.user.upsert({
        where: { email: 'admin@phase1.local' },
        update: {},
        create: {
            email: 'admin@phase1.local',
            name: 'システム管理者',
            role: client_1.UserRole.admin,
            department: 'TWR',
        },
    });
    for (const r of rows) {
        const property = await prisma.property.upsert({
            where: { buildingCode_roomNumber: { buildingCode: r.buildingCode, roomNumber: r.roomNumber } },
            update: {},
            create: {
                buildingCode: r.buildingCode,
                roomNumber: r.roomNumber,
                name: `${r.buildingCode}棟 ${r.roomNumber}号室`,
                category: client_1.PropertyCategory.KUBUN_MANSION,
                location: client_1.PropertyLocation.DOMESTIC,
                status: r.propertyStatus,
                country: '日本',
                acquisitionCostJpy: r.acquisitionCostJpy,
                localCurrency: client_1.CurrencyCode.JPY,
                exchangeRate: 1,
                annualPropertyTax: r.annualPropertyTax,
                managementFeeMonthly: r.managementFeeMonthly,
                bookValue: r.bookValue ?? undefined,
                bookValueDate: r.bookValue !== null ? SHEET_DATE : undefined,
                memo: r.notes ?? undefined,
            },
        });
        // Lease (only if the row has lease info)
        if (r.leaseStart && r.leaseEnd && r.leaseStatus && r.monthlyRent !== null) {
            await prisma.lease.create({
                data: {
                    propertyId: property.id,
                    tenantName: r.leaseStatus === client_1.LeaseStatus.CORPORATE_HOUSING ? '社宅利用者' : null,
                    tenantType: client_1.TenantType.INDIVIDUAL,
                    startDate: new Date(r.leaseStart),
                    endDate: new Date(r.leaseEnd),
                    monthlyRent: r.monthlyRent,
                    commonAreaFee: 0,
                    managementTrustFee: r.managementTrustFee,
                    securityDeposit: r.securityDeposit ?? 0,
                    keyMoney: 0,
                    negotiatedRent: r.negotiatedRent ?? undefined,
                    rentIncreaseAmount: r.rentIncrease ?? undefined,
                    rentIncreaseRate: r.rentIncreaseRate ?? undefined,
                    status: r.leaseStatus,
                    notes: r.notes ?? undefined,
                },
            });
        }
        // Current-month financial snapshot derived from the sheet
        const rent = r.monthlyRent ?? 0;
        const trust = r.managementTrustFee;
        const mgmt = r.managementFeeMonthly;
        const taxM = Math.round(r.annualPropertyTax / 12);
        await prisma.monthlyFinancial.upsert({
            where: { propertyId_year_month: { propertyId: property.id, year: SEED_YEAR, month: SEED_MONTH } },
            update: {},
            create: {
                propertyId: property.id,
                year: SEED_YEAR,
                month: SEED_MONTH,
                rentalIncome: rent,
                managementFee: mgmt,
                managementTrustFee: trust,
                propertyTax: taxM,
                daysInPeriod: 31,
                occupiedDays: r.monthlyRent !== null ? 31 : 0,
            },
        });
    }
    const propertyCount = await prisma.property.count();
    const leaseCount = await prisma.lease.count();
    const finCount = await prisma.monthlyFinancial.count();
    console.log(`✅ Seeded ${propertyCount} properties, ${leaseCount} leases, ${finCount} monthly financials`);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map