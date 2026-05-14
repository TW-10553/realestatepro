import { VacancyRecord } from '../types'

export const mockVacancies: VacancyRecord[] = [
  {
    id: 'vac-001',
    propertyId: 'prop-002',
    unit: '403号室',
    vacancyStartDate: '2025-07-01',
    offeringRent: 152_000,
    recruitingMedia: ['SUUMO', 'HOMES', '仲介会社'],
    previewCount: 8,
    applicationCount: 1,
    notes: '前テナント退去後リフォーム済み。条件見直し検討中。',
  },
  {
    id: 'vac-002',
    propertyId: 'prop-003',
    unit: '4F',
    vacancyStartDate: '2025-06-01',
    offeringRent: 380_000,
    recruitingMedia: ['仲介会社', 'その他'],
    previewCount: 3,
    applicationCount: 0,
    notes: 'アミューズメント系退去後。飲食・物販テナントを優先募集中。',
  },
]
