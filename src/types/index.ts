export type CurrencyCode = 'JPY' | 'USD' | 'AUD' | 'THB' | 'EUR' | 'SGD'
export type CurrencyDisplay = '円' | 'ドル' | '両方'

export type PropertyCategory =
  | '区分マンション'
  | '一棟マンション'
  | '戸建'
  | '店舗'
  | '事務所'
  | 'ホテルコンド'
  | '社員寮'

export type PropertyLocation = '国内' | '海外'

export type PropertyStatus = '保有中' | '空室あり' | '売却済' | '改修中' | '購入予定' | '検討中'

export type PropertyStructure = 'RC' | 'SRC' | '木造' | '鉄骨' | '軽量鉄骨' | 'その他'

export type RightsType = '所有権' | '区分所有権' | '借地権' | '定期借地権'

export type ManagementType = '自主管理' | '管理委託' | 'ホテル管理' | 'サブリース'

export interface Property {
  id: string
  name: string
  roomNumber?: string
  category: PropertyCategory
  location: PropertyLocation
  status: PropertyStatus
  country: string
  prefecture: string
  address: string
  // Building physical specs
  structure?: PropertyStructure
  floorArea: number
  landArea?: number
  totalUnits?: number
  ownedUnits?: number
  floors?: number
  constructionDate: string
  rightsType?: RightsType
  // Management
  managementType?: ManagementType
  managementCompany: string
  personInCharge?: string
  // Acquisition
  acquisitionDate: string
  purchasePrice?: number         // 物件価格（取得費用別）
  acquisitionExpenses?: number   // 諸費用（仲介料・登記・税等）
  acquisitionCostJPY: number     // 取得総額（円）
  sellerName?: string
  brokerageCompany?: string
  purchaseContractFile?: string  // 契約書ファイル（売買契約書）
  closingStatementFile?: string  // 決済書類（Closing Statement等）
  acquisitionMemo?: string       // 取得時メモ（特記事項）
  localCurrency: CurrencyCode
  exchangeRate: number
  acquisitionCostLocal: number
  // Valuation & financing
  currentValuation: number
  loanBalance: number
  ownEquity?: number             // 自己資金（頭金・取得費）
  bookValue: number
  depreciationYearly: number
  remarks: string
  memo?: string                  // 物件メモ（運用上の覚書・申し送り等）
}

// 物件タスク
export type TaskPriority = 'high' | 'medium' | 'low'

export interface PropertyTask {
  id: string
  propertyId: string
  title: string
  description?: string
  dueDate?: string
  priority: TaskPriority
  completed: boolean
  createdAt: string
}

export type LeaseStatus = '契約中' | '退去予定' | '退去済' | '空室'
export type TenantType = '個人' | '法人'

export interface LeaseContract {
  id: string
  propertyId: string
  tenantName: string
  tenantType: TenantType
  unit?: string
  floorArea: number
  startDate: string
  endDate: string
  renewalNoticeDate: string
  monthlyRent: number
  commonAreaFee: number
  securityDeposit: number
  keyMoney: number
  renewalFee?: number        // 更新料
  guarantorCompany?: string  // 保証会社
  tenantPhone?: string       // 居住者電話番号
  tenantEmail?: string       // 居住者メールアドレス
  status: LeaseStatus
  leaseContractFile?: string   // 契約書（賃貸借契約書の添付）
  notes: string
}

export interface MonthlyFinancial {
  id: string
  propertyId: string
  year: number
  month: number
  // Income
  rentalIncome: number
  commonAreaFee: number
  parkingIncome: number
  keyMoneyIncome?: number      // 礼金収入
  renewalFeeIncome?: number    // 更新料収入
  otherIncome: number
  // Operating expenses
  managementFee: number
  repairFee: number
  insuranceFee: number
  propertyTax: number
  cityPlanningTax?: number     // 都市計画税
  hoaFee?: number              // 管理費・共益費（区分所有者負担）
  waterUtility?: number        // 水道光熱費
  cleaningFee?: number         // 清掃費
  otherExpenses: number
  // Financing
  loanRepayment: number
  loanInterest: number
  depreciationMonthly: number
}

export interface FinancialSummary {
  totalIncome: number
  operatingExpenses: number
  noi: number
  cashFlow: number
  pl: number
  grossYield: number
  netYield: number
}

export type RepairCategory =
  | '設備修繕'
  | '外壁・屋根'
  | '内装'
  | '設備交換'
  | '清掃'
  | '緊急修繕'
  | 'その他'

export type RepairStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled'

export interface RepairRecord {
  id: string
  propertyId: string
  reportedDate: string
  completedDate?: string
  category: RepairCategory
  description: string
  contractor: string
  costEstimate: number
  costActual?: number
  status: RepairStatus
  warrantyExpiry?: string
  notes: string
}

export type DocumentCategory =
  | '売買契約書'
  | '登記事項証明書'
  | '賃貸借契約書'
  | '修繕報告書'
  | '決算書'
  | '保険証券'
  | '点検報告書'
  | 'その他'

export interface PropertyDocument {
  id: string
  propertyId: string
  name: string
  category: DocumentCategory
  fileSize: string
  uploadDate: string
  uploadedBy: string
  description?: string
}

export type NotificationPriority = 'high' | 'medium' | 'low'
export type NotificationType =
  | 'lease_expiry'
  | 'rent_arrears'
  | 'repair_due'
  | 'inspection_due'
  | 'loan_payment'
  | 'insurance_renewal'

export interface AppNotification {
  id: string
  type: NotificationType
  propertyId: string
  title: string
  message: string
  dueDate: string
  priority: NotificationPriority
  read: boolean
  createdAt: string
  actionUrl?: string
}

export type UserRole = 'admin' | 'asset_manager' | 'pm' | 'viewer'

export interface AppUser {
  id: string
  name: string
  email: string
  role: UserRole
  department: string
  lastLogin: string
}

// Vacancy management
export type VacancyRecruitingMedia = 'SUUMO' | 'HOMES' | 'at home' | '仲介会社' | 'その他'

export interface VacancyRecord {
  id: string
  propertyId: string
  unit?: string
  vacancyStartDate: string
  expectedEndDate?: string
  offeringRent: number
  recruitingMedia: VacancyRecruitingMedia[]
  previewCount: number
  applicationCount: number
  notes: string
}
