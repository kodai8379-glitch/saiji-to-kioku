export interface JapaneseSeasonHeader {
  month: number;
  monthKanji: string;
  wafuMonth: string;
  sekki: string;
}

const WAFU_MONTHS = [
  '睦月',
  '如月',
  '弥生',
  '卯月',
  '皐月',
  '水無月',
  '文月',
  '葉月',
  '長月',
  '神無月',
  '霜月',
  '師走',
] as const;

const KANJI_MONTHS = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
] as const;

const SEKKI_BY_MONTH: Array<{
  firstDay: number;
  firstName: string;
  secondDay: number;
  secondName: string;
}> = [
  { firstDay: 5, firstName: '小寒', secondDay: 20, secondName: '大寒' },
  { firstDay: 4, firstName: '立春', secondDay: 19, secondName: '雨水' },
  { firstDay: 5, firstName: '啓蟄', secondDay: 20, secondName: '春分' },
  { firstDay: 5, firstName: '清明', secondDay: 20, secondName: '穀雨' },
  { firstDay: 5, firstName: '立夏', secondDay: 21, secondName: '小満' },
  { firstDay: 6, firstName: '芒種', secondDay: 21, secondName: '夏至' },
  { firstDay: 7, firstName: '小暑', secondDay: 23, secondName: '大暑' },
  { firstDay: 7, firstName: '立秋', secondDay: 23, secondName: '処暑' },
  { firstDay: 7, firstName: '白露', secondDay: 23, secondName: '秋分' },
  { firstDay: 8, firstName: '寒露', secondDay: 23, secondName: '霜降' },
  { firstDay: 7, firstName: '立冬', secondDay: 22, secondName: '小雪' },
  { firstDay: 7, firstName: '大雪', secondDay: 22, secondName: '冬至' },
];

/**
 * Returns the Japanese traditional month name and 24 solar term (二十四節気)
 * for a given Date.
 */
export function getJapaneseSeasonHeader(date: Date): JapaneseSeasonHeader {
  const monthIdx = date.getMonth();
  const day = date.getDate();
  const month = monthIdx + 1;

  const current = SEKKI_BY_MONTH[monthIdx];
  let sekki: string;
  if (day >= current.secondDay) {
    sekki = current.secondName;
  } else if (day >= current.firstDay) {
    sekki = current.firstName;
  } else {
    const prevIdx = (monthIdx + 11) % 12;
    sekki = SEKKI_BY_MONTH[prevIdx].secondName;
  }

  return {
    month,
    monthKanji: KANJI_MONTHS[monthIdx],
    wafuMonth: WAFU_MONTHS[monthIdx],
    sekki,
  };
}
