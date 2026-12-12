/**
 * 단어장 · 단어 · 학습 진도 타입
 * (나중에 Supabase로 옮겨도 이 타입을 그대로 재사용할 수 있음)
 */

/** 사용자 정의(또는 기본) 단어장 */
export interface WordBook {
  id: string
  name: string
  createdAt: number
  /** true면 앱에 기본 제공되는 테스트 단어장 (삭제 불가) */
  isDefault?: boolean
}

/** 하나의 TOEIC 단어 (특정 단어장에 속함) */
export interface Word {
  id: string
  wordBookId: string
  english: string
  korean: string
  partOfSpeech: string
  example: string
  exampleMeaning: string
}

/** 단어 입력/수정 폼에서 사용하는 필드 (id·wordBookId 제외) */
export type WordInput = Omit<Word, 'id' | 'wordBookId'>

/** 한 단어장 안의 단어별 암기 여부 (단어 id → 암기 완료) */
export type ProgressMap = Record<string, boolean>

/** 단어장별 암기 상태 (단어장 id → ProgressMap) */
export type ProgressByBook = Record<string, ProgressMap>

/** 단어장별 현재 학습 중인 단어 id */
export type StudyPositionByBook = Record<string, string | null>

/** 단어 목록 필터 종류 */
export type WordFilter = 'all' | 'memorized' | 'unmemorized'
