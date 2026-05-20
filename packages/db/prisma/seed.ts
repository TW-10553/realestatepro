/**
 * Curated 5-property seed for Phase 1.
 *
 * Rule: properties located in New York are entered & stored in USD —
 * `acquisitionCostLocal` holds the USD figure and `acquisitionCostJpy`
 * is the converted JPY value at `exchangeRate`. All other (domestic)
 * properties remain JPY-native (exchangeRate = 1, localCurrency = JPY).
 *
 * Monthly financial rows for 2026-05 give the yield endpoints fresh
 * data to read against today's date.
 */
import {
  PrismaClient,
  PropertyCategory,
  PropertyLocation,
  PropertyStatus,
  PropertyStructure,
  RightsType,
  ManagementType,
  CurrencyCode,
  LeaseStatus,
  TenantType,
  UserRole,
} from '@prisma/client'

const prisma = new PrismaClient()

const SHEET_DATE = new Date('2025-12-31')
const SEED_YEAR  = 2026
const SEED_MONTH = 5

// 2026-05 spot rate used for NY conversion. Stored on the property so
// historical USD figures remain auditable; calc utilities multiply
// localCost × exchangeRate when comparing portfolio-wide.
const USD_JPY = 155.0

interface SeedProperty {
  buildingCode:         string
  roomNumber:           string | null
  name:                 string
  category:             PropertyCategory
  location:             PropertyLocation
  country:              string
  prefecture:           string | null
  address:              string | null
  structure:            PropertyStructure
  floorArea:            number
  totalUnits:           number | null
  floors:               number | null
  constructionDate:     string
  rightsType:           RightsType
  managementType:       ManagementType
  managementCompany:    string
  personInCharge:       string
  // Money — when localCurrency === USD, the *Local fields are USD and
  // *Jpy is the converted JPY equivalent at exchangeRate.
  localCurrency:        CurrencyCode
  exchangeRate:         number
  acquisitionCostLocal: number    // local-currency purchase price
  bookValueLocal:       number    // local-currency book value
  monthlyRentLocal:     number    // local-currency monthly rent
  managementTrustFee:   number    // monthly, local currency
  managementFeeMonthly: number    // monthly, local currency
  annualPropertyTax:    number    // annual, local currency
  securityDeposit:      number    // local currency
  leaseStart:           string
  leaseEnd:             string
  leaseStatus:          LeaseStatus
  status:               PropertyStatus
  memo:                 string | null
}

const properties: SeedProperty[] = [
  {
    buildingCode: 'NYC',
    roomNumber: '2401',
    name: 'Manhattan Midtown Condo 2401',
    category: PropertyCategory.KUBUN_MANSION,
    location: PropertyLocation.OVERSEAS,
    country: 'USA',
    prefecture: 'New York',
    address: '350 W 42nd St, Manhattan, NY 10036',
    structure: PropertyStructure.RC,
    floorArea: 78.5,
    totalUnits: 240,
    floors: 42,
    constructionDate: '2015-06-30',
    rightsType: RightsType.OWNERSHIP,
    managementType: ManagementType.OUTSOURCED,
    managementCompany: 'Midtown Property Mgmt LLC',
    personInCharge: '田中 智子',
    localCurrency: CurrencyCode.USD,
    exchangeRate: USD_JPY,
    acquisitionCostLocal: 1_250_000,     // $1.25M
    bookValueLocal:       1_180_000,     // $1.18M
    monthlyRentLocal:         6_800,     // $6,800/mo
    managementTrustFee:         340,     // 5% PM fee
    managementFeeMonthly:       950,     // HOA + bldg mgmt
    annualPropertyTax:       18_200,     // NYC RE tax
    securityDeposit:          6_800,     // 1 month
    leaseStart: '2025-09-01',
    leaseEnd:   '2027-08-31',
    leaseStatus: LeaseStatus.ACTIVE,
    status: PropertyStatus.HOLDING,
    memo: '海外物件 (米ドル建て) — USD→JPY 換算済み',
  },
  {
    buildingCode: 'TKY',
    roomNumber: '1106',
    name: '麻布十番レジデンス 1106',
    category: PropertyCategory.KUBUN_MANSION,
    location: PropertyLocation.DOMESTIC,
    country: '日本',
    prefecture: '東京都',
    address: '東京都港区麻布十番2-3-4',
    structure: PropertyStructure.RC,
    floorArea: 62.3,
    totalUnits: 88,
    floors: 14,
    constructionDate: '2018-03-15',
    rightsType: RightsType.SECTIONAL,
    managementType: ManagementType.OUTSOURCED,
    managementCompany: '東京PMサービス株式会社',
    personInCharge: '佐々木 雄一',
    localCurrency: CurrencyCode.JPY,
    exchangeRate: 1,
    acquisitionCostLocal:  99_300_000,
    bookValueLocal:        88_141_231,
    monthlyRentLocal:         458_000,
    managementTrustFee:         9_160,
    managementFeeMonthly:      74_390,
    annualPropertyTax:        196_177,
    securityDeposit:          458_000,
    leaseStart: '2025-02-08',
    leaseEnd:   '2027-02-07',
    leaseStatus: LeaseStatus.ACTIVE,
    status: PropertyStatus.HOLDING,
    memo: null,
  },
  {
    buildingCode: 'OSK',
    roomNumber: '1508',
    name: '梅田スカイレジデンス 1508',
    category: PropertyCategory.KUBUN_MANSION,
    location: PropertyLocation.DOMESTIC,
    country: '日本',
    prefecture: '大阪府',
    address: '大阪府大阪市北区梅田1-1-1',
    structure: PropertyStructure.SRC,
    floorArea: 58.1,
    totalUnits: 120,
    floors: 22,
    constructionDate: '2017-09-22',
    rightsType: RightsType.SECTIONAL,
    managementType: ManagementType.OUTSOURCED,
    managementCompany: '関西アセットマネジメント',
    personInCharge: '高橋 美咲',
    localCurrency: CurrencyCode.JPY,
    exchangeRate: 1,
    acquisitionCostLocal:  83_200_000,
    bookValueLocal:        74_237_799,
    monthlyRentLocal:         448_000,
    managementTrustFee:         8_960,
    managementFeeMonthly:      77_250,
    annualPropertyTax:        238_537,
    securityDeposit:          448_000,
    leaseStart: '2024-10-05',
    leaseEnd:   '2026-10-04',
    leaseStatus: LeaseStatus.ACTIVE,
    status: PropertyStatus.HOLDING,
    memo: null,
  },
  {
    buildingCode: 'YOK',
    roomNumber: '807',
    name: 'みなとみらいタワーズ 807',
    category: PropertyCategory.KUBUN_MANSION,
    location: PropertyLocation.DOMESTIC,
    country: '日本',
    prefecture: '神奈川県',
    address: '神奈川県横浜市西区みなとみらい3-1-1',
    structure: PropertyStructure.RC,
    floorArea: 91.4,
    totalUnits: 320,
    floors: 30,
    constructionDate: '2019-12-01',
    rightsType: RightsType.SECTIONAL,
    managementType: ManagementType.OUTSOURCED,
    managementCompany: '横浜PM',
    personInCharge: '中村 健一',
    localCurrency: CurrencyCode.JPY,
    exchangeRate: 1,
    acquisitionCostLocal: 179_000_000,
    bookValueLocal:       181_753_386,
    monthlyRentLocal:         400_000,
    managementTrustFee:         8_000,
    managementFeeMonthly:      41_320,
    annualPropertyTax:        193_404,
    securityDeposit:          400_000,
    leaseStart: '2024-08-16',
    leaseEnd:   '2026-08-15',
    leaseStatus: LeaseStatus.ACTIVE,
    status: PropertyStatus.HOLDING,
    memo: null,
  },
  {
    buildingCode: 'FUK',
    roomNumber: '404',
    name: '博多シーサイドコート 404',
    category: PropertyCategory.KUBUN_MANSION,
    location: PropertyLocation.DOMESTIC,
    country: '日本',
    prefecture: '福岡県',
    address: '福岡県福岡市博多区博多駅前2-2-2',
    structure: PropertyStructure.RC,
    floorArea: 70.0,
    totalUnits: 96,
    floors: 18,
    constructionDate: '2016-05-30',
    rightsType: RightsType.SECTIONAL,
    managementType: ManagementType.OUTSOURCED,
    managementCompany: '九州プロパティマネジメント',
    personInCharge: '小林 直樹',
    localCurrency: CurrencyCode.JPY,
    exchangeRate: 1,
    acquisitionCostLocal: 120_000_000,
    bookValueLocal:       116_315_760,
    monthlyRentLocal:         260_000,
    managementTrustFee:         5_200,
    managementFeeMonthly:      24_580,
    annualPropertyTax:        174_651,
    securityDeposit:          490_000,
    leaseStart: '2024-02-15',
    leaseEnd:   '2026-02-14',
    leaseStatus: LeaseStatus.ACTIVE,
    status: PropertyStatus.HOLDING,
    memo: null,
  },
]

async function main() {
  console.log('🌱 Seeding 5 curated properties (1 NY in USD, 4 Japan in JPY)…')

  // Wipe everything so re-runs land on a fresh 5-property portfolio.
  // FKs on leases/financials/etc. cascade on property delete.
  await prisma.monthlyFinancial.deleteMany({})
  await prisma.lease.deleteMany({})
  await prisma.property.deleteMany({})

  await prisma.user.upsert({
    where: { email: 'admin@phase1.local' },
    update: {},
    create: {
      email:      'admin@phase1.local',
      name:       'システム管理者',
      role:       UserRole.admin,
      department: 'TWR',
    },
  })

  for (const r of properties) {
    const isUsd          = r.localCurrency === CurrencyCode.USD
    const acquisitionJpy = Math.round(r.acquisitionCostLocal * r.exchangeRate)
    const bookValueJpy   = Math.round(r.bookValueLocal       * r.exchangeRate)
    const rentJpy        = Math.round(r.monthlyRentLocal     * r.exchangeRate)
    const trustJpy       = Math.round(r.managementTrustFee   * r.exchangeRate)
    const mgmtJpy        = Math.round(r.managementFeeMonthly * r.exchangeRate)
    const taxAnnualJpy   = Math.round(r.annualPropertyTax    * r.exchangeRate)
    const depositJpy     = Math.round(r.securityDeposit      * r.exchangeRate)

    const property = await prisma.property.upsert({
      where:  { buildingCode_roomNumber: { buildingCode: r.buildingCode, roomNumber: r.roomNumber ?? '' } },
      update: {},
      create: {
        buildingCode:         r.buildingCode,
        roomNumber:           r.roomNumber,
        name:                 r.name,
        category:             r.category,
        location:             r.location,
        status:               r.status,
        country:              r.country,
        prefecture:           r.prefecture,
        address:              r.address,
        structure:            r.structure,
        floorArea:            r.floorArea,
        totalUnits:           r.totalUnits,
        floors:               r.floors,
        constructionDate:     new Date(r.constructionDate),
        rightsType:           r.rightsType,
        managementType:       r.managementType,
        managementCompany:    r.managementCompany,
        personInCharge:       r.personInCharge,
        acquisitionCostJpy:   acquisitionJpy,
        localCurrency:        r.localCurrency,
        exchangeRate:         r.exchangeRate,
        acquisitionCostLocal: isUsd ? r.acquisitionCostLocal : null,
        bookValue:            bookValueJpy,
        bookValueDate:        SHEET_DATE,
        annualPropertyTax:    taxAnnualJpy,
        managementFeeMonthly: mgmtJpy,
        memo:                 r.memo,
      },
    })

    await prisma.lease.create({
      data: {
        propertyId:         property.id,
        tenantName:         isUsd ? 'Smith Holdings LLC' : '個人入居者',
        tenantType:         isUsd ? TenantType.CORPORATE : TenantType.INDIVIDUAL,
        startDate:          new Date(r.leaseStart),
        endDate:             new Date(r.leaseEnd),
        monthlyRent:        rentJpy,
        commonAreaFee:      0,
        managementTrustFee: trustJpy,
        securityDeposit:    depositJpy,
        keyMoney:           0,
        status:             r.leaseStatus,
      },
    })

    await prisma.monthlyFinancial.upsert({
      where: { propertyId_year_month: { propertyId: property.id, year: SEED_YEAR, month: SEED_MONTH } },
      update: {},
      create: {
        propertyId:         property.id,
        year:               SEED_YEAR,
        month:              SEED_MONTH,
        rentalIncome:       rentJpy,
        managementFee:      mgmtJpy,
        managementTrustFee: trustJpy,
        propertyTax:        Math.round(taxAnnualJpy / 12),
        daysInPeriod:       31,
        occupiedDays:       31,
      },
    })
  }

  const propertyCount = await prisma.property.count()
  const leaseCount    = await prisma.lease.count()
  const finCount      = await prisma.monthlyFinancial.count()
  console.log(`✅ Seeded ${propertyCount} properties, ${leaseCount} leases, ${finCount} monthly financials`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
