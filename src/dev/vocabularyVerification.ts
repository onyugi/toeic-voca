import { createClient } from '@supabase/supabase-js'
import { supabase, supabasePublishableKey, supabaseUrl } from '../lib/supabase'
import {
  getStudyPositions,
  getWordBooks,
  getWordProgress,
  getWords,
  type VocabularyReadResult,
} from '../services/vocabularyReadService'
import {
  progressFromRows,
  studyPositionsFromRows,
  timestampFromColumn,
  wordBookFromRow,
  wordFromRow,
  type StudyPositionRow,
  type WordBookRow,
  type WordProgressRow,
  type WordRow,
} from '../services/vocabularyMapper'

/**
 * 임시 검증.
 * 변환 입력은 이 파일 안의 객체만 사용하고, DB에는 쓰지 않는다.
 */

export interface CheckResult {
  name: string
  ok: boolean
  detail: string
}

const BOOK_ID = '11111111-1111-4111-8111-111111111111'
const WORD_ID = '22222222-2222-4222-8222-222222222222'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const CREATED_AT = '2024-06-15T12:30:00.000Z'

export function runMapperChecks(): CheckResult[] {
  return [
    checkCreatedAt(),
    checkIsDefault(),
    checkWordBookId(),
    checkNullTextFields(),
    checkProgress(),
    checkStudyPosition(),
    checkIdsStayStrings(),
    checkInvalidDate(),
    checkEmptyId(),
  ]
}

export async function runReadChecks(): Promise<CheckResult[]> {
  const checks: CheckResult[] = []
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    checks.push({
      name: '로그인 세션 확인',
      ok: false,
      detail: error.message,
    })
    return checks
  }

  const session = data.session
  const userId = session?.user.id ?? null
  checks.push({
    name: '로그인 세션 확인',
    ok: Boolean(session && userId),
    detail: userId ? `user.id ${userId}` : '세션 없음',
  })

  if (!userId || !session) {
    checks.push(await describeRead('세션 없음 · getWordBooks', getWordBooks(USER_ID)))
    checks.push(await describeMissingUserId())
    return checks
  }

  checks.push(await describeRead('getWordBooks', getWordBooks(userId)))
  checks.push(await describeRead('getWords', getWords(userId)))
  checks.push(await describeRead('getWordProgress', getWordProgress(userId)))
  checks.push(await describeRead('getStudyPositions', getStudyPositions(userId)))
  checks.push(await describeMissingUserId())
  checks.push(await describeAnonymousRead(userId))
  return checks
}

function checkCreatedAt(): CheckResult {
  const book = wordBookFromRow(bookRow({ created_at: CREATED_AT }))
  const expected = Date.parse(CREATED_AT)
  const nullBook = wordBookFromRow(bookRow({ created_at: null }))
  const ok = book.createdAt === expected && nullBook.createdAt === 0
  return {
    name: 'created_at → createdAt',
    ok,
    detail: `ISO ${book.createdAt}, null ${nullBook.createdAt}, 기대값 ${expected}`,
  }
}

function checkIsDefault(): CheckResult {
  const yes = wordBookFromRow(bookRow({ is_default: true }))
  const no = wordBookFromRow(bookRow({ is_default: false }))
  const empty = wordBookFromRow(bookRow({ is_default: null }))
  const ok =
    yes.isDefault === true &&
    no.isDefault === undefined &&
    empty.isDefault === undefined
  return {
    name: 'is_default → isDefault',
    ok,
    detail: `true ${String(yes.isDefault)}, false ${String(no.isDefault)}, null ${String(empty.isDefault)}`,
  }
}

function checkWordBookId(): CheckResult {
  const word = wordFromRow(wordRow())
  return {
    name: 'word_book_id → wordBookId',
    ok: word.wordBookId === BOOK_ID,
    detail: word.wordBookId,
  }
}

function checkNullTextFields(): CheckResult {
  const word = wordFromRow(
    wordRow({
      part_of_speech: null,
      example: null,
      example_meaning: null,
    }),
  )
  const ok =
    word.partOfSpeech === '' && word.example === '' && word.exampleMeaning === ''
  return {
    name: 'null 텍스트 필드',
    ok,
    detail: `품사 "${word.partOfSpeech}", 예문 "${word.example}", 해석 "${word.exampleMeaning}"`,
  }
}

function checkProgress(): CheckResult {
  const rows: WordProgressRow[] = [
    progressRow({ word_id: WORD_ID, is_memorized: true }),
    progressRow({
      word_id: '44444444-4444-4444-8444-444444444444',
      is_memorized: null,
    }),
    progressRow({
      word_id: '55555555-5555-4555-8555-555555555555',
      is_memorized: false,
    }),
  ]
  const progress = progressFromRows(rows)
  const book = progress[BOOK_ID]
  const ok =
    book?.[WORD_ID] === true &&
    book?.['44444444-4444-4444-8444-444444444444'] === false &&
    book?.['55555555-5555-4555-8555-555555555555'] === false
  return {
    name: 'word_progress 암기 여부',
    ok,
    detail: JSON.stringify(book ?? null),
  }
}

function checkStudyPosition(): CheckResult {
  const rows: StudyPositionRow[] = [
    {
      user_id: USER_ID,
      word_book_id: BOOK_ID,
      current_word_id: WORD_ID,
      updated_at: '2024-06-15T00:00:00.000Z',
    },
    {
      user_id: USER_ID,
      word_book_id: BOOK_ID,
      current_word_id: '66666666-6666-4666-8666-666666666666',
      updated_at: '2024-06-16T00:00:00.000Z',
    },
    {
      user_id: USER_ID,
      word_book_id: '77777777-7777-4777-8777-777777777777',
      current_word_id: null,
      updated_at: '2024-06-15T00:00:00.000Z',
    },
  ]
  const positions = studyPositionsFromRows(rows)
  const ok =
    positions[BOOK_ID] === '66666666-6666-4666-8666-666666666666' &&
    positions['77777777-7777-4777-8777-777777777777'] === null
  return {
    name: 'current_word_id 변환',
    ok,
    detail: JSON.stringify(positions),
  }
}

function checkIdsStayStrings(): CheckResult {
  const book = wordBookFromRow(bookRow())
  const word = wordFromRow(wordRow())
  const ok =
    book.id === BOOK_ID &&
    word.id === WORD_ID &&
    typeof book.id === 'string' &&
    typeof word.wordBookId === 'string'
  return {
    name: 'ID 문자열 유지',
    ok,
    detail: `${book.id} / ${word.id}`,
  }
}

function checkInvalidDate(): CheckResult {
  const thrown = capture(() => timestampFromColumn('not-a-date'))
  const fromRow = capture(() => wordBookFromRow(bookRow({ created_at: '2024-13-99' })))
  const ok = thrown.includes('날짜를 변환할 수 없습니다') && fromRow.includes('날짜를 변환할 수 없습니다')
  return {
    name: '잘못된 날짜',
    ok,
    detail: `timestampFromColumn: ${thrown} / wordBookFromRow: ${fromRow}`,
  }
}

function checkEmptyId(): CheckResult {
  const book = capture(() => wordBookFromRow(bookRow({ id: '' })))
  const word = capture(() => wordFromRow(wordRow({ word_book_id: '   ' })))
  const progress = capture(() =>
    progressFromRows([progressRow({ word_id: '' })]),
  )
  const ok = book.includes('값이 없습니다') && word.includes('값이 없습니다') && progress.includes('값이 없습니다')
  return {
    name: '빈 필수 ID',
    ok,
    detail: `book: ${book} / word: ${word} / progress: ${progress}`,
  }
}

async function describeMissingUserId(): Promise<CheckResult> {
  const empty = await getWordBooks('')
  const blank = await getWords('   ')
  const ok =
    !empty.ok &&
    empty.error.code === null &&
    empty.error.message.includes('userId') &&
    !blank.ok &&
    blank.error.code === null
  const emptyDetail = empty.ok ? '성공으로 반환됨' : `${empty.error.code ?? '코드 없음'} ${empty.error.message}`
  const blankDetail = blank.ok ? '성공으로 반환됨' : `${blank.error.code ?? '코드 없음'} ${blank.error.message}`
  return {
    name: 'userId 없음',
    ok,
    detail: `빈 문자열: ${emptyDetail} / 공백: ${blankDetail}`,
  }
}

async function describeAnonymousRead(userId: string): Promise<CheckResult> {
  const anonymous = createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
  const result = await getWordBooks(userId, anonymous)
  const detail = result.ok
    ? `오류 없이 ${result.data.length}행이 반환되었습니다.`
    : `${result.error.code ?? '코드 없음'} ${result.error.message}`
  return {
    name: '세션 없음 조회',
    ok: !result.ok && result.error.code !== 'MAPPING_ERROR' && result.error.code !== null,
    detail,
  }
}

async function describeRead(
  name: string,
  pending: Promise<VocabularyReadResult<unknown>>,
): Promise<CheckResult> {
  const result = await pending
  if (!result.ok) {
    return {
      name,
      ok: false,
      detail: `${result.error.code ?? '코드 없음'} ${result.error.message}`,
    }
  }
  return {
    name,
    ok: true,
    detail: `행 ${countRows(result.data)}개`,
  }
}

function countRows(data: unknown): number {
  if (Array.isArray(data)) return data.length
  if (data && typeof data === 'object') {
    return Object.values(data as Record<string, unknown>).reduce<number>((sum, value) => {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return sum + Object.keys(value as object).length
      }
      return sum + 1
    }, 0)
  }
  return 0
}

function capture(run: () => unknown): string {
  try {
    run()
    return '예외 없음'
  } catch (error) {
    return error instanceof Error ? error.message : '알 수 없는 예외'
  }
}

function bookRow(overrides: Partial<WordBookRow> = {}): WordBookRow {
  return {
    id: BOOK_ID,
    user_id: USER_ID,
    name: '임시 단어장',
    created_at: CREATED_AT,
    is_default: false,
    ...overrides,
  }
}

function wordRow(overrides: Partial<WordRow> = {}): WordRow {
  return {
    id: WORD_ID,
    user_id: USER_ID,
    word_book_id: BOOK_ID,
    english: 'verify',
    korean: '검증하다',
    part_of_speech: 'verb',
    example: 'Verify the result.',
    example_meaning: '결과를 검증하다.',
    created_at: CREATED_AT,
    ...overrides,
  }
}

function progressRow(overrides: Partial<WordProgressRow> = {}): WordProgressRow {
  return {
    user_id: USER_ID,
    word_id: WORD_ID,
    word_book_id: BOOK_ID,
    is_memorized: false,
    updated_at: CREATED_AT,
    ...overrides,
  }
}
