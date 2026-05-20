/**
 * Country dropdown list. Japan first, then the markets where the
 * portfolio actually has overseas exposure (USA for NY), followed by
 * a comprehensive alphabetical list for future deals. Each entry has
 * an English label (canonical) plus Japanese label for UI display.
 *
 * Storage uses the Japanese label (matches existing schema/seed data).
 */
export interface Country {
  /** Value stored in `property.country` — Japanese display name. */
  value: string
  /** Japanese display label (same as value, for clarity). */
  jp: string
  /** English label, shown in parens in the option. */
  en: string
}

export const COUNTRIES: Country[] = [
  // — Primary markets —
  { value: '日本',            jp: '日本',            en: 'Japan' },
  { value: 'USA',             jp: 'アメリカ合衆国',   en: 'United States' },

  // — Asia-Pacific —
  { value: 'シンガポール',     jp: 'シンガポール',     en: 'Singapore' },
  { value: 'タイ',            jp: 'タイ',            en: 'Thailand' },
  { value: 'マレーシア',       jp: 'マレーシア',       en: 'Malaysia' },
  { value: 'インドネシア',     jp: 'インドネシア',     en: 'Indonesia' },
  { value: 'フィリピン',       jp: 'フィリピン',       en: 'Philippines' },
  { value: 'ベトナム',         jp: 'ベトナム',         en: 'Vietnam' },
  { value: '台湾',            jp: '台湾',            en: 'Taiwan' },
  { value: '香港',            jp: '香港',            en: 'Hong Kong' },
  { value: '韓国',            jp: '韓国',            en: 'South Korea' },
  { value: '中国',            jp: '中国',            en: 'China' },
  { value: 'インド',          jp: 'インド',          en: 'India' },

  // — Oceania —
  { value: 'オーストラリア',   jp: 'オーストラリア',   en: 'Australia' },
  { value: 'ニュージーランド', jp: 'ニュージーランド', en: 'New Zealand' },

  // — Europe —
  { value: 'イギリス',         jp: 'イギリス',         en: 'United Kingdom' },
  { value: 'ドイツ',           jp: 'ドイツ',           en: 'Germany' },
  { value: 'フランス',         jp: 'フランス',         en: 'France' },
  { value: 'イタリア',         jp: 'イタリア',         en: 'Italy' },
  { value: 'スペイン',         jp: 'スペイン',         en: 'Spain' },
  { value: 'ポルトガル',       jp: 'ポルトガル',       en: 'Portugal' },
  { value: 'オランダ',         jp: 'オランダ',         en: 'Netherlands' },
  { value: 'ベルギー',         jp: 'ベルギー',         en: 'Belgium' },
  { value: 'スイス',           jp: 'スイス',           en: 'Switzerland' },
  { value: 'オーストリア',     jp: 'オーストリア',     en: 'Austria' },
  { value: 'スウェーデン',     jp: 'スウェーデン',     en: 'Sweden' },
  { value: 'ノルウェー',       jp: 'ノルウェー',       en: 'Norway' },
  { value: 'デンマーク',       jp: 'デンマーク',       en: 'Denmark' },
  { value: 'フィンランド',     jp: 'フィンランド',     en: 'Finland' },
  { value: 'アイルランド',     jp: 'アイルランド',     en: 'Ireland' },
  { value: 'ポーランド',       jp: 'ポーランド',       en: 'Poland' },
  { value: 'チェコ',           jp: 'チェコ',           en: 'Czech Republic' },
  { value: 'ギリシャ',         jp: 'ギリシャ',         en: 'Greece' },

  // — Americas —
  { value: 'カナダ',           jp: 'カナダ',           en: 'Canada' },
  { value: 'メキシコ',         jp: 'メキシコ',         en: 'Mexico' },
  { value: 'ブラジル',         jp: 'ブラジル',         en: 'Brazil' },
  { value: 'アルゼンチン',     jp: 'アルゼンチン',     en: 'Argentina' },
  { value: 'チリ',             jp: 'チリ',             en: 'Chile' },

  // — Middle East / Africa —
  { value: 'アラブ首長国連邦', jp: 'アラブ首長国連邦', en: 'United Arab Emirates' },
  { value: 'サウジアラビア',   jp: 'サウジアラビア',   en: 'Saudi Arabia' },
  { value: 'イスラエル',       jp: 'イスラエル',       en: 'Israel' },
  { value: 'トルコ',           jp: 'トルコ',           en: 'Turkey' },
  { value: '南アフリカ',       jp: '南アフリカ',       en: 'South Africa' },
  { value: 'エジプト',         jp: 'エジプト',         en: 'Egypt' },
]
