import type {
  ProgressByBook,
  StudyPositionByBook,
  Word,
  WordBook,
} from '../types/vocabulary'

/**
 * Supabase 행과 앱 타입 사이의 변환.
 * 이 파일은 저장소를 호출하지 않는다.
 */

/** word_books 테이블 행 */
export interface WordBookRow {
  id: string
  user_id: string
  name: string | null
  created_at: string | null
  is_default: boolean | null
}

/** words 테이블 행 */
export interface WordRow {
  id: string
  user_id: string
  word_book_id: string
  english: string | null
  korean: string | null
  part_of_speech: string | null
  example: string | null
  example_meaning: string | null
  created_at: string | null
}

/** word_progress 테이블 행. id 컬럼은 없다. */
export interface WordProgressRow {
  user_id: string
  word_id: string
  word_book_id: string
  is_memorized: boolean | null
  updated_at: string | null
}

/** study_positions 테이블 행. id 컬럼은 없다. */
export interface StudyPositionRow {
  user_id: string
  word_book_id: string
  current_word_id: string | null
  updated_at: string | null
}

export function wordBookFromRow(row: WordBookRow): WordBook {
  return {
    id: requireId(row.id, 'word_books.id'),
    name: textOrEmpty(row.name),
    createdAt: timestampFromColumn(row.created_at),
    ...(row.is_default === true ? { isDefault: true } : {}),
  }
}

export function wordBookToRow(book: WordBook, userId: string): WordBookRow {
  return {
    id: requireId(book.id, 'WordBook.id'),
    user_id: requireId(userId, 'userId'),
    name: book.name,
    created_at: timestampToColumn(book.createdAt),
    is_default: book.isDefault === true,
  }
}

export function wordFromRow(row: WordRow): Word {
  return {
    id: requireId(row.id, 'words.id'),
    wordBookId: requireId(row.word_book_id, 'words.word_book_id'),
    english: textOrEmpty(row.english),
    korean: textOrEmpty(row.korean),
    partOfSpeech: textOrEmpty(row.part_of_speech),
    example: textOrEmpty(row.example),
    exampleMeaning: textOrEmpty(row.example_meaning),
  }
}

export function wordToRow(word: Word, userId: string): WordRow {
  return {
    id: requireId(word.id, 'Word.id'),
    user_id: requireId(userId, 'userId'),
    word_book_id: requireId(word.wordBookId, 'Word.wordBookId'),
    english: word.english,
    korean: word.korean,
    part_of_speech: word.partOfSpeech,
    example: word.example,
    example_meaning: word.exampleMeaning,
    created_at: null,
  }
}

/** 진도 행을 단어장별 맵으로 모은다. null 암기 값은 false다. */
export function progressFromRows(rows: WordProgressRow[]): ProgressByBook {
  const progress: ProgressByBook = {}
  for (const row of rows) {
    const bookId = requireId(row.word_book_id, 'word_progress.word_book_id')
    const wordId = requireId(row.word_id, 'word_progress.word_id')
    const bookProgress = progress[bookId] ?? {}
    bookProgress[wordId] = row.is_memorized === true
    progress[bookId] = bookProgress
  }
  return progress
}

/** 앱의 진도 맵을 행 목록으로 펼친다. */
export function progressToRows(
  progress: ProgressByBook,
  userId: string,
): WordProgressRow[] {
  const ownerId = requireId(userId, 'userId')
  const rows: WordProgressRow[] = []
  for (const [bookId, bookProgress] of Object.entries(progress)) {
    for (const [wordId, memorized] of Object.entries(bookProgress)) {
      rows.push({
        user_id: ownerId,
        word_book_id: requireId(bookId, 'progress.wordBookId'),
        word_id: requireId(wordId, 'progress.wordId'),
        is_memorized: memorized === true,
        updated_at: null,
      })
    }
  }
  return rows
}

/**
 * 학습 위치 행을 단어장별 맵으로 모은다.
 * 같은 단어장 행이 여러 개면 updated_at이 가장 늦은 값을 쓴다.
 * current_word_id가 null이면 그 단어장의 위치는 null이다.
 */
export function studyPositionsFromRows(
  rows: StudyPositionRow[],
): StudyPositionByBook {
  const sorted = [...rows].sort(
    (left, right) =>
      timestampFromColumn(left.updated_at) - timestampFromColumn(right.updated_at),
  )
  const positions: StudyPositionByBook = {}
  for (const row of sorted) {
    const bookId = requireId(row.word_book_id, 'study_positions.word_book_id')
    positions[bookId] = row.current_word_id
  }
  return positions
}

export function studyPositionsToRows(
  positions: StudyPositionByBook,
  userId: string,
): StudyPositionRow[] {
  const ownerId = requireId(userId, 'userId')
  return Object.entries(positions).map(([bookId, wordId]) => ({
    user_id: ownerId,
    word_book_id: requireId(bookId, 'studyPosition.wordBookId'),
    current_word_id: wordId,
    updated_at: null,
  }))
}

function textOrEmpty(value: string | null): string {
  return value ?? ''
}

function requireId(value: string | null | undefined, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${field} 값이 없습니다.`)
  }
  return value
}

/** timestamptz 문자열을 앱의 밀리초 숫자로 바꾼다. null은 0이다. */
export function timestampFromColumn(value: string | null): number {
  if (value == null || value.trim() === '') return 0
  const time = Date.parse(value)
  if (Number.isNaN(time)) {
    throw new Error(`날짜를 변환할 수 없습니다: ${value}`)
  }
  return time
}

/** 앱의 밀리초 숫자를 timestamptz 문자열로 바꾼다. */
export function timestampToColumn(value: number): string {
  if (!Number.isFinite(value)) {
    throw new Error(`날짜 숫자가 올바르지 않습니다: ${value}`)
  }
  return new Date(value).toISOString()
}
