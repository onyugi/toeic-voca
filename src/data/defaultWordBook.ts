import type { Word, WordBook } from '../types/vocabulary'

/** 기본(테스트) 단어장 ID — 기존 진도 마이그레이션에도 사용 */
export const DEFAULT_WORD_BOOK_ID = 'default-toeic'

/** 앱 최초 실행 시 제공되는 기본 단어장 */
export const defaultWordBook: WordBook = {
  id: DEFAULT_WORD_BOOK_ID,
  name: '기본 TOEIC 단어',
  createdAt: 0,
  isDefault: true,
}

/**
 * 테스트용 TOEIC 단어 10개 (기존 data/words.ts 내용 유지)
 * 기본 단어장에 속하도록 wordBookId를 붙였다.
 */
export const defaultWords: Word[] = [
  {
    id: '1',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'accomplish',
    korean: '성취하다, 완수하다',
    partOfSpeech: 'verb',
    example: 'We accomplished the project ahead of schedule.',
    exampleMeaning: '우리는 예정보다 일찍 프로젝트를 완수했다.',
  },
  {
    id: '2',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'allocate',
    korean: '할당하다, 배분하다',
    partOfSpeech: 'verb',
    example: 'The manager allocated extra funds to marketing.',
    exampleMeaning: '매니저는 마케팅에 추가 자금을 할당했다.',
  },
  {
    id: '3',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'competent',
    korean: '유능한, 능숙한',
    partOfSpeech: 'adjective',
    example: 'She is a competent negotiator in international deals.',
    exampleMeaning: '그녀는 국제 거래에서 유능한 협상가다.',
  },
  {
    id: '4',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'deadline',
    korean: '마감일',
    partOfSpeech: 'noun',
    example: 'Please submit the report before the deadline.',
    exampleMeaning: '마감일 전에 보고서를 제출해 주세요.',
  },
  {
    id: '5',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'efficient',
    korean: '효율적인',
    partOfSpeech: 'adjective',
    example: 'The new software made our workflow more efficient.',
    exampleMeaning: '새 소프트웨어 덕분에 업무 흐름이 더 효율적이 되었다.',
  },
  {
    id: '6',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'negotiate',
    korean: '협상하다',
    partOfSpeech: 'verb',
    example: 'They negotiated a better contract with the supplier.',
    exampleMeaning: '그들은 공급업체와 더 나은 계약을 협상했다.',
  },
  {
    id: '7',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'postpone',
    korean: '연기하다',
    partOfSpeech: 'verb',
    example: 'The meeting was postponed until next Monday.',
    exampleMeaning: '회의는 다음 주 월요일로 연기되었다.',
  },
  {
    id: '8',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'revenue',
    korean: '수익, 매출',
    partOfSpeech: 'noun',
    example: 'Annual revenue increased by 15 percent this year.',
    exampleMeaning: '올해 연간 매출이 15퍼센트 증가했다.',
  },
  {
    id: '9',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'substantial',
    korean: '상당한, 중요한',
    partOfSpeech: 'adjective',
    example: 'The company made a substantial investment in R&D.',
    exampleMeaning: '그 회사는 연구개발에 상당한 투자를 했다.',
  },
  {
    id: '10',
    wordBookId: DEFAULT_WORD_BOOK_ID,
    english: 'verify',
    korean: '확인하다, 검증하다',
    partOfSpeech: 'verb',
    example: 'Please verify the customer information before shipping.',
    exampleMeaning: '배송 전에 고객 정보를 확인해 주세요.',
  },
]
