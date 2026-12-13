import {
  DEFAULT_WORD_BOOK_ID,
  defaultWordBook,
  defaultWords,
} from '../data/defaultWordBook'
import type {
  ProgressByBook,
  ProgressMap,
  StudyPositionByBook,
  Word,
  WordBook,
} from '../types/vocabulary'

/**
 * 앱 데이터 저장소 (localStorage)
 *
 * 키를 역할별로 분리해 두었다.
 * 나중에 Supabase로 옮길 때는 이 파일의 구현만 교체하면 된다.
 */

const KEYS = {
  wordBooks: 'toeic-voca-wordbooks',
  words: 'toeic-voca-words',
  progress: 'toeic-voca-progress-by-book',
  studyPosition: 'toeic-voca-study-position',
  /** 이전 버전(단일 ProgressMap) 키 — 마이그레이션용 */
  legacyProgress: 'toeic-voca-progress',
} as const

/** 앱이 실제로 쓰는 localStorage 키. 백업은 이 목록만 읽는다. */
export const APP_STORAGE_KEYS = KEYS

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    console.warn(`저장 실패: ${key}`)
  }
}

/** 앱 전체 스냅샷 */
export interface AppData {
  wordBooks: WordBook[]
  words: Word[]
  progressByBook: ProgressByBook
  studyPositionByBook: StudyPositionByBook
}

/** 기본 데이터 + (있으면) 구버전 진도 마이그레이션 */
export function createInitialAppData(): AppData {
  const legacy = readJson<ProgressMap | null>(KEYS.legacyProgress, null)

  const progressByBook: ProgressByBook = {
    [DEFAULT_WORD_BOOK_ID]: legacy && typeof legacy === 'object' ? legacy : {},
  }

  return {
    wordBooks: [defaultWordBook],
    words: [...defaultWords],
    progressByBook,
    studyPositionByBook: {},
  }
}

/** 저장된 앱 데이터를 불러온다. 없으면 초기 데이터를 만들고 저장한다. */
export function loadAppData(): AppData {
  const existingBooks = localStorage.getItem(KEYS.wordBooks)

  // 아직 새 구조를 쓴 적 없으면 초기화 (+ 구 진도 이전)
  if (!existingBooks) {
    const initial = createInitialAppData()
    saveAppData(initial)
    // 구 키는 남겨 두되, 이후에는 progress-by-book만 사용
    return initial
  }

  const wordBooks = readJson<WordBook[]>(KEYS.wordBooks, [defaultWordBook])
  let words = readJson<Word[]>(KEYS.words, [...defaultWords])
  const progressByBook = readJson<ProgressByBook>(KEYS.progress, {})
  const studyPositionByBook = readJson<StudyPositionByBook>(
    KEYS.studyPosition,
    {},
  )

  // 기본 단어장이 삭제·누락된 경우 복구
  const hasDefault = wordBooks.some((b) => b.id === DEFAULT_WORD_BOOK_ID)
  if (!hasDefault) {
    wordBooks.unshift(defaultWordBook)
  }

  // 기본 단어 10개가 없으면 다시 넣기 (사용자 추가 단어는 유지)
  const defaultWordIds = new Set(defaultWords.map((w) => w.id))
  const existingDefaultIds = new Set(
    words
      .filter((w) => w.wordBookId === DEFAULT_WORD_BOOK_ID)
      .map((w) => w.id),
  )
  for (const word of defaultWords) {
    if (!existingDefaultIds.has(word.id)) {
      words.push(word)
    }
  }
  // wordBookId가 빠진 구 데이터 보정
  words = words.map((w) =>
    w.wordBookId
      ? w
      : { ...w, wordBookId: DEFAULT_WORD_BOOK_ID },
  )

  // 기본 단어 id가 다른 단어장에 잘못 있지 않도록 정리하지는 않음 (사용자 데이터 보존)
  void defaultWordIds

  return { wordBooks, words, progressByBook, studyPositionByBook }
}

/** 앱 데이터 전체를 저장 */
export function saveAppData(data: AppData): void {
  writeJson(KEYS.wordBooks, data.wordBooks)
  writeJson(KEYS.words, data.words)
  writeJson(KEYS.progress, data.progressByBook)
  writeJson(KEYS.studyPosition, data.studyPositionByBook)
}

export function saveWordBooks(wordBooks: WordBook[]): void {
  writeJson(KEYS.wordBooks, wordBooks)
}

export function saveWords(words: Word[]): void {
  writeJson(KEYS.words, words)
}

export function saveProgressByBook(progress: ProgressByBook): void {
  writeJson(KEYS.progress, progress)
}

export function saveStudyPositionByBook(
  positions: StudyPositionByBook,
): void {
  writeJson(KEYS.studyPosition, positions)
}
