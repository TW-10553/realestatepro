import { PropertyDocument } from '../types'

export const mockDocuments: PropertyDocument[] = [
  // prop-001
  { id: 'doc-001', propertyId: 'prop-001', name: '売買契約書_恵比寿マンション.pdf', category: '売買契約書', fileSize: '2.4 MB', uploadDate: '2021-04-05', uploadedBy: '田中 智子', description: '取得時売買契約書' },
  { id: 'doc-002', propertyId: 'prop-001', name: '建物登記事項証明書_2021.pdf', category: '登記事項証明書', fileSize: '1.1 MB', uploadDate: '2021-04-10', uploadedBy: '田中 智子' },
  { id: 'doc-003', propertyId: 'prop-001', name: '賃貸借契約書_山田太郎.pdf', category: '賃貸借契約書', fileSize: '0.9 MB', uploadDate: '2022-04-28', uploadedBy: '佐々木 雄一' },
  { id: 'doc-004', propertyId: 'prop-001', name: '火災保険証券_2025.pdf', category: '保険証券', fileSize: '0.5 MB', uploadDate: '2025-04-01', uploadedBy: '佐々木 雄一' },
  // prop-002
  { id: 'doc-005', propertyId: 'prop-002', name: '売買契約書_西新宿マンション.pdf', category: '売買契約書', fileSize: '3.8 MB', uploadDate: '2019-08-20', uploadedBy: '田中 智子' },
  { id: 'doc-006', propertyId: 'prop-002', name: '建物登記事項証明書_2019.pdf', category: '登記事項証明書', fileSize: '1.5 MB', uploadDate: '2019-08-25', uploadedBy: '田中 智子' },
  { id: 'doc-007', propertyId: 'prop-002', name: '外壁修繕工事報告書_2025.pdf', category: '修繕報告書', fileSize: '4.2 MB', uploadDate: '2025-07-01', uploadedBy: '鈴木 建設' },
  { id: 'doc-008', propertyId: 'prop-002', name: 'エレベーター点検報告書_2025.pdf', category: '点検報告書', fileSize: '1.8 MB', uploadDate: '2025-10-20', uploadedBy: '三菱エレベーター' },
  { id: 'doc-009', propertyId: 'prop-002', name: '賃貸管理決算報告書_2025Q4.pdf', category: '決算書', fileSize: '2.1 MB', uploadDate: '2026-01-15', uploadedBy: '日本管財' },
  // prop-003
  { id: 'doc-010', propertyId: 'prop-003', name: '売買契約書_心斎橋ビル.pdf', category: '売買契約書', fileSize: '3.2 MB', uploadDate: '2018-03-25', uploadedBy: '田中 智子' },
  { id: 'doc-011', propertyId: 'prop-003', name: '賃貸借契約書_ファミリーマート.pdf', category: '賃貸借契約書', fileSize: '1.2 MB', uploadDate: '2018-04-01', uploadedBy: '佐々木 雄一' },
  { id: 'doc-012', propertyId: 'prop-003', name: '原状回復工事報告書_4F.pdf', category: '修繕報告書', fileSize: '5.6 MB', uploadDate: '2026-02-01', uploadedBy: '大阪内装工事' },
  { id: 'doc-013', propertyId: 'prop-003', name: '火災保険証券_2025.pdf', category: '保険証券', fileSize: '0.7 MB', uploadDate: '2025-04-01', uploadedBy: '佐々木 雄一' },
  // prop-004
  { id: 'doc-014', propertyId: 'prop-004', name: '売買契約書_Bangkok.pdf', category: '売買契約書', fileSize: '4.1 MB', uploadDate: '2022-06-05', uploadedBy: '田中 智子' },
  { id: 'doc-015', propertyId: 'prop-004', name: 'Master_Lease_Agreement_2022.pdf', category: '賃貸借契約書', fileSize: '2.8 MB', uploadDate: '2022-07-01', uploadedBy: '佐々木 雄一' },
  { id: 'doc-016', propertyId: 'prop-004', name: 'Property_Inspection_2025.pdf', category: '点検報告書', fileSize: '1.9 MB', uploadDate: '2025-10-01', uploadedBy: 'CBRE Thailand' },
  // prop-005
  { id: 'doc-017', propertyId: 'prop-005', name: '売買契約書_三軒茶屋戸建.pdf', category: '売買契約書', fileSize: '2.6 MB', uploadDate: '2020-11-05', uploadedBy: '田中 智子' },
  { id: 'doc-018', propertyId: 'prop-005', name: '賃貸借契約書_グローバルIT.pdf', category: '賃貸借契約書', fileSize: '1.0 MB', uploadDate: '2021-01-05', uploadedBy: '佐々木 雄一' },
  { id: 'doc-019', propertyId: 'prop-005', name: '給湯器交換工事報告書_2025.pdf', category: '修繕報告書', fileSize: '0.8 MB', uploadDate: '2025-12-12', uploadedBy: '世田谷設備' },
]
