import { APP_STORAGE_KEYS } from '../storage/appStorage'
import { supabase, supabasePublishableKey, supabaseUrl } from '../lib/supabase'
import {
  getStudyPositions,
  getWordBooks,
  getWordProgress,
  getWords,
  type VocabularyReadError,
} from '../services/vocabularyReadService'
import type { ProgressByBook } from '../types/vocabulary'
import {
  countSnapshot,
  createLocalBackup,
  isRecord,
  type KeySnapshot,
  type LocalBackupFile,
  type LocalBackupKey,
} from './localBackup'

/**
 * 이전 사전 검사.
 * 서버는 읽기만 하고, localStorage와 데이터베이스에는 쓰지 않는다.
 */

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const TABLE_COLUMNS = {
  word_books: ['id', 'user_id', 'name', 'created_at', 'is_default'],
  words: [
    'id',
    'user_id',
    'word_book_id',
    'english',
    'korean',
    'part_of_speech',
    'example',
    'example_meaning',
    'created_at',
  ],
  word_progress: ['user_id', 'word_id', 'word_book_id', 'is_memorized', 'updated_at'],
  study_positions: ['user_id', 'word_book_id', 'current_word_id', 'updated_at'],
} as const

const ID_COLUMNS = [
  'word_books.id',
  'words.id',
  'words.word_book_id',
  'word_progress.word_id',
  'word_progress.word_book_id',
  'study_positions.word_book_id',
  'study_positions.current_word_id',
] as const

export interface Finding {
  level: 'error' | 'warning'
  message: string
}

export interface CountCell {
  state: 'ok' | 'error'
  count: number | null
  detail: string | null
}

export interface ComparisonRow {
  label: string
  local: CountCell
  server: CountCell
}

export interface ColumnReport {
  table: string
  column: string
  type: string
  format: string
  nullability: string
  constraints: string
}

export interface IdPlanRow {
  kind: '단어장' | '단어'
  localId: string
  uuid: boolean
}

export interface MigrationPrecheckReport {
  checkedAt: string
  userId: string | null
  email: string | null
  sessionOk: boolean
  accountOk: boolean
  comparison: ComparisonRow[]
  findings: Finding[]
  schemaOk: boolean
  schemaMessage: string
  columns: ColumnReport[]
  idRows: IdPlanRow[]
  idPlan: string
  ready: boolean
  blockedReasons: string[]
}

interface Account {
  id: string | null
  email: string | null
}

export async function runMigrationPrecheck(): Promise<MigrationPrecheckReport> {
  const account = await readSignedInAccount()
  const backup = createLocalBackup(account)
  const findings = inspectLocal(backup)
  const comparison = await compareWithServer(account.id, backup)
  const schema = await readSchema()
  const idRows = collectIds(backup)
  const idPlan = describeIdPlan(schema.columns, idRows)
  const serverFailed = comparison.some((row) => row.server.state === 'error')
  const serverOccupied = comparison.some(
    (row) => row.server.state === 'ok' && (row.server.count ?? 0) > 0,
  )
  const integrityOk = findings.every((finding) => finding.level !== 'error')
  const ready =
    account.id !== null &&
    account.email !== null &&
    !serverFailed &&
    !serverOccupied &&
    integrityOk

  const blockedReasons: string[] = []
  if (!account.id) blockedReasons.push('로그인 세션이 없습니다.')
  if (account.id && !account.email) {
    blockedReasons.push('이메일이 없어 계정을 확인하지 못했습니다.')
  }
  for (const row of comparison) {
    if (row.server.state === 'error') {
      blockedReasons.push(`${row.label} 조회 실패: ${row.server.detail ?? '오류'}`)
    } else if ((row.server.count ?? 0) > 0) {
      blockedReasons.push(
        `서버에 ${row.label} ${row.server.count}건이 있어 이전을 중단합니다. 자동으로 덮어쓰지 않습니다.`,
      )
    }
  }
  if (!integrityOk) {
    const errorCount = findings.filter((finding) => finding.level === 'error').length
    blockedReasons.push(`로컬 데이터 무결성 오류 ${errorCount}건이 있습니다.`)
  }

  return {
    checkedAt: new Date().toISOString(),
    userId: account.id,
    email: account.email,
    sessionOk: account.id !== null,
    accountOk: account.id !== null && account.email !== null,
    comparison,
    findings,
    schemaOk: schema.ok,
    schemaMessage: schema.message,
    columns: schema.columns,
    idRows,
    idPlan,
    ready,
    blockedReasons,
  }
}

export async function readSignedInAccount(): Promise<Account> {
  const { data, error } = await supabase.auth.getSession()
  if (error || !data.session?.user) return { id: null, email: null }
  const user = data.session.user
  return {
    id: user.id,
    email: typeof user.email === 'string' && user.email.trim() !== '' ? user.email : null,
  }
}

async function compareWithServer(
  userId: string | null,
  backup: LocalBackupFile,
): Promise<ComparisonRow[]> {
  const localBooks = localCell(APP_STORAGE_KEYS.wordBooks, backup)
  const localWords = localCell(APP_STORAGE_KEYS.words, backup)
  const localProgress = localCell(APP_STORAGE_KEYS.progress, backup)
  const localPositions = localCell(APP_STORAGE_KEYS.studyPosition, backup)

  if (!userId) {
    const missing = errorCell('로그인 세션이 없어 조회하지 않았습니다.')
    return [
      { label: '단어장', local: localBooks, server: missing },
      { label: '단어', local: localWords, server: missing },
      { label: '암기 기록', local: localProgress, server: missing },
      { label: '학습 위치', local: localPositions, server: missing },
    ]
  }

  const [books, words, progress, positions] = await Promise.all([
    getWordBooks(userId),
    getWords(userId),
    getWordProgress(userId),
    getStudyPositions(userId),
  ])

  return [
    {
      label: '단어장',
      local: localBooks,
      server: books.ok ? okCell(books.data.length) : errorCell(formatReadError(books.error)),
    },
    {
      label: '단어',
      local: localWords,
      server: words.ok ? okCell(words.data.length) : errorCell(formatReadError(words.error)),
    },
    {
      label: '암기 기록',
      local: localProgress,
      server: progress.ok
        ? okCell(countProgressMap(progress.data))
        : errorCell(formatReadError(progress.error)),
    },
    {
      label: '학습 위치',
      local: localPositions,
      server: positions.ok
        ? okCell(Object.keys(positions.data).length)
        : errorCell(formatReadError(positions.error)),
    },
  ]
}

function inspectLocal(backup: LocalBackupFile): Finding[] {
  const findings: Finding[] = []
  const books = readBooks(backup.keys[APP_STORAGE_KEYS.wordBooks], findings)
  const words = readWords(backup.keys[APP_STORAGE_KEYS.words], books, findings)
  readProgress(backup.keys[APP_STORAGE_KEYS.progress], books, words, findings)
  readPositions(backup.keys[APP_STORAGE_KEYS.studyPosition], books, words, findings)
  noteLegacy(backup.keys[APP_STORAGE_KEYS.legacyProgress], findings)
  noteIdShapes(books, words, findings)
  return findings
}

interface LocalBook {
  id: string
  createdAt: number
}

interface LocalWord {
  id: string
  wordBookId: string
}

function readBooks(snapshot: KeySnapshot, findings: Finding[]): LocalBook[] {
  if (!snapshot.present) {
    findings.push({ level: 'error', message: '단어장 데이터가 없습니다.' })
    return []
  }
  if (!Array.isArray(snapshot.value)) {
    findings.push({ level: 'error', message: '단어장 데이터는 배열이어야 합니다.' })
    return []
  }

  const books: LocalBook[] = []
  const seen = new Set<string>()
  snapshot.value.forEach((item, index) => {
    if (!isRecord(item)) {
      findings.push({ level: 'error', message: `단어장 ${index + 1}번째 항목이 객체가 아닙니다.` })
      return
    }
    const id = requireText(item.id, `단어장 ${index + 1}의 ID`, findings)
    const name = requireText(item.name, `단어장 ${index + 1}의 이름`, findings)
    if (id && seen.has(id)) {
      findings.push({ level: 'error', message: `단어장 ID가 중복됩니다: ${id}` })
    }
    if (id) seen.add(id)
    if (name !== null && name.trim() === '') {
      findings.push({ level: 'error', message: `단어장 이름이 비어 있습니다: ${id ?? index + 1}` })
    }
    const createdAt = item.createdAt
    if (typeof createdAt !== 'number' || !Number.isFinite(createdAt)) {
      findings.push({
        level: 'error',
        message: `단어장 날짜가 올바른 숫자가 아닙니다: ${id ?? index + 1}`,
      })
    } else if (createdAt === 0) {
      findings.push({
        level: 'warning',
        message: `단어장 "${id}"의 createdAt이 0입니다. 기본 단어장에서 쓰는 값입니다.`,
      })
    }
    if ('isDefault' in item && typeof item.isDefault !== 'boolean') {
      findings.push({
        level: 'error',
        message: `단어장 "${id ?? index + 1}"의 isDefault가 불리언이 아닙니다.`,
      })
    }
    if (id && typeof createdAt === 'number' && Number.isFinite(createdAt)) {
      books.push({ id, createdAt })
    }
  })
  return books
}

function readWords(
  snapshot: KeySnapshot,
  books: LocalBook[],
  findings: Finding[],
): LocalWord[] {
  if (!snapshot.present) {
    findings.push({ level: 'error', message: '단어 데이터가 없습니다.' })
    return []
  }
  if (!Array.isArray(snapshot.value)) {
    findings.push({ level: 'error', message: '단어 데이터는 배열이어야 합니다.' })
    return []
  }

  const bookIds = new Set(books.map((book) => book.id))
  const words: LocalWord[] = []
  const seen = new Set<string>()
  snapshot.value.forEach((item, index) => {
    if (!isRecord(item)) {
      findings.push({ level: 'error', message: `단어 ${index + 1}번째 항목이 객체가 아닙니다.` })
      return
    }
    const id = requireText(item.id, `단어 ${index + 1}의 ID`, findings)
    const wordBookId = requireText(item.wordBookId, `단어 ${index + 1}의 단어장 ID`, findings)
    const english = requireText(item.english, `단어 ${index + 1}의 영어`, findings)
    const korean = requireText(item.korean, `단어 ${index + 1}의 한국어`, findings)
    requireStringField(item.partOfSpeech, `단어 ${index + 1}의 품사`, findings)
    requireStringField(item.example, `단어 ${index + 1}의 예문`, findings)
    requireStringField(item.exampleMeaning, `단어 ${index + 1}의 예문 해석`, findings)
    if (english !== null && english.trim() === '') {
      findings.push({ level: 'error', message: `단어 ${index + 1}의 영어가 비어 있습니다.` })
    }
    if (korean !== null && korean.trim() === '') {
      findings.push({ level: 'error', message: `단어 ${index + 1}의 한국어가 비어 있습니다.` })
    }
    if (id && seen.has(id)) {
      findings.push({ level: 'error', message: `단어 ID가 중복됩니다: ${id}` })
    }
    if (id) seen.add(id)
    if (wordBookId && !bookIds.has(wordBookId)) {
      findings.push({
        level: 'error',
        message: `단어 "${id ?? index + 1}"가 존재하지 않는 단어장 "${wordBookId}"를 가리킵니다.`,
      })
    }
    if (id && wordBookId) words.push({ id, wordBookId })
  })
  return words
}

function readProgress(
  snapshot: KeySnapshot,
  books: LocalBook[],
  words: LocalWord[],
  findings: Finding[],
) {
  if (!snapshot.present) return
  if (!isRecord(snapshot.value)) {
    findings.push({ level: 'error', message: '암기 기록은 객체여야 합니다.' })
    return
  }

  const bookIds = new Set(books.map((book) => book.id))
  const wordById = new Map(words.map((word) => [word.id, word]))
  for (const [bookId, bookProgress] of Object.entries(snapshot.value)) {
    if (!bookIds.has(bookId)) {
      findings.push({
        level: 'error',
        message: `암기 기록이 존재하지 않는 단어장 "${bookId}"에 있습니다.`,
      })
    }
    if (!isRecord(bookProgress)) {
      findings.push({ level: 'error', message: `단어장 "${bookId}"의 암기 기록이 객체가 아닙니다.` })
      continue
    }
    for (const [wordId, memorized] of Object.entries(bookProgress)) {
      if (typeof memorized !== 'boolean') {
        findings.push({
          level: 'error',
          message: `암기 값 "${bookId}/${wordId}"가 불리언이 아닙니다.`,
        })
      }
      const word = wordById.get(wordId)
      if (!word) {
        findings.push({
          level: 'error',
          message: `암기 기록이 존재하지 않는 단어 "${wordId}"를 가리킵니다.`,
        })
      } else if (word.wordBookId !== bookId) {
        findings.push({
          level: 'error',
          message: `암기 기록 "${wordId}"가 단어의 단어장 "${word.wordBookId}"와 다른 "${bookId}"에 있습니다.`,
        })
      }
    }
  }
}

function readPositions(
  snapshot: KeySnapshot,
  books: LocalBook[],
  words: LocalWord[],
  findings: Finding[],
) {
  if (!snapshot.present) return
  if (!isRecord(snapshot.value)) {
    findings.push({ level: 'error', message: '학습 위치는 객체여야 합니다.' })
    return
  }

  const bookIds = new Set(books.map((book) => book.id))
  for (const [bookId, wordId] of Object.entries(snapshot.value)) {
    if (!bookIds.has(bookId)) {
      findings.push({
        level: 'error',
        message: `학습 위치가 존재하지 않는 단어장 "${bookId}"에 있습니다.`,
      })
      continue
    }
    if (wordId === null) continue
    if (typeof wordId !== 'string' || wordId.trim() === '') {
      findings.push({
        level: 'error',
        message: `단어장 "${bookId}"의 학습 위치가 단어 ID가 아닙니다.`,
      })
      continue
    }
    const word = words.find((item) => item.id === wordId && item.wordBookId === bookId)
    if (!word) {
      findings.push({
        level: 'error',
        message: `학습 위치 "${wordId}"가 단어장 "${bookId}"의 단어가 아닙니다.`,
      })
    }
  }
}

function noteLegacy(snapshot: KeySnapshot, findings: Finding[]) {
  if (!snapshot.present) return
  findings.push({
    level: 'warning',
    message:
      '구 키 toeic-voca-progress가 남아 있습니다. 백업에는 포함하지만 삭제하거나 자동으로 옮기지 않습니다.',
  })
  if (snapshot.jsonType !== 'object') {
    findings.push({
      level: 'warning',
      message: '구 키 toeic-voca-progress의 자료형이 객체가 아닙니다.',
    })
  }
}

function noteIdShapes(books: LocalBook[], words: LocalWord[], findings: Finding[]) {
  const bookIds = books.map((book) => book.id).filter((id) => !isUuid(id))
  const wordIds = words.map((word) => word.id).filter((id) => !isUuid(id))
  if (bookIds.length === 0 && wordIds.length === 0) return
  findings.push({
    level: 'warning',
    message: `UUID가 아닌 ID가 있습니다. 단어장 ${bookIds.length}개, 단어 ${wordIds.length}개. 로컬 ID는 변경하지 않습니다.`,
  })
}

function collectIds(backup: LocalBackupFile): IdPlanRow[] {
  const rows: IdPlanRow[] = []
  const books = backup.keys[APP_STORAGE_KEYS.wordBooks].value
  const words = backup.keys[APP_STORAGE_KEYS.words].value
  if (Array.isArray(books)) {
    for (const item of books) {
      if (!isRecord(item) || typeof item.id !== 'string') continue
      rows.push({ kind: '단어장', localId: item.id, uuid: isUuid(item.id) })
    }
  }
  if (Array.isArray(words)) {
    for (const item of words) {
      if (!isRecord(item) || typeof item.id !== 'string') continue
      rows.push({ kind: '단어', localId: item.id, uuid: isUuid(item.id) })
    }
  }
  return rows
}

function describeIdPlan(columns: ColumnReport[], rows: IdPlanRow[]): string {
  const idColumns = columns.filter((column) =>
    ID_COLUMNS.includes(`${column.table}.${column.column}` as (typeof ID_COLUMNS)[number]),
  )
  const formats = new Set(idColumns.map((column) => column.format))
  const nonUuid = rows.filter((row) => !row.uuid).length
  const shared = rows.filter((row) => row.localId === 'default-toeic' || /^[0-9]+$/.test(row.localId))

  const lines = [
    '기존 ID는 바꾸지 않습니다. 대응표가 필요하면 이전을 실행하는 시점에만 메모리에서 만들고, 이번 단계에서는 저장하지 않습니다.',
  ]

  if (idColumns.length === 0 || [...formats].some((format) => format === '미확인')) {
    lines.push(
      '일부 ID 컬럼 타입은 확인하지 못했습니다. 확인된 값만 사용하고, 확인되지 않은 타입은 가정하지 않습니다.',
    )
  } else if (formats.size === 1 && formats.has('uuid')) {
    lines.push(
      '확인된 ID 컬럼 타입은 uuid입니다. 문자열 ID를 그 컬럼에 그대로 넣을 수 없으므로, 로컬 ID → 새 UUID 대응표로 단어장·단어·암기 기록·학습 위치를 같은 ID끼리 연결해야 합니다.',
    )
  } else if (formats.size === 1 && formats.has('not-uuid')) {
    lines.push(
      'ID 컬럼은 UUID가 아닌 문자열로 확인되었습니다. 오류 메시지에 text 또는 varchar라는 타입 이름이 없어 둘은 구분하지 못했고, 그 구분은 미확인입니다. 로컬 ID를 UUID로 바꾸지 않습니다.',
    )
  } else {
    lines.push(
      `ID 컬럼 format이 서로 다릅니다: ${[...formats].join(', ')}. 컬럼마다 확인된 값만 따르고, 나머지는 미확인입니다.`,
    )
  }

  if (nonUuid > 0) {
    lines.push(`UUID가 아닌 로컬 ID는 ${nonUuid}개입니다.`)
  }
  if (shared.length > 0) {
    lines.push(
      'default-toeic와 숫자 ID는 앱 기본값이라 사용자마다 같을 수 있습니다. id가 계정과 무관한 전역 기본키인지는 명세에 Primary Key 설명이 있을 때만 확인합니다. 없으면 미확인이며, 공통 ID를 그대로 넣지 않습니다.',
    )
  }

  const primaryKeys = idColumns.filter((column) => column.constraints.includes('Primary Key'))
  if (primaryKeys.length === 0) {
    lines.push('기본키와 UNIQUE, 외래키 제약은 명세에 없으면 미확인입니다.')
  }

  return lines.join(' ')
}

async function readSchema(): Promise<{
  ok: boolean
  message: string
  columns: ColumnReport[]
}> {
  const { data, error } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (error || !token) {
    return unavailable('로그인 세션이 없어 컬럼 타입을 읽지 못했습니다. 타입은 미확인입니다.')
  }

  let response: Response
  try {
    response = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        apikey: supabasePublishableKey,
        Authorization: `Bearer ${token}`,
        Accept: 'application/openapi+json',
      },
    })
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : '요청 실패'
    return unavailable(`OpenAPI 요청에 실패했습니다. 컬럼 타입은 미확인입니다. (${message})`)
  }

  if (!response.ok) {
    return probeColumnTypes(
      `OpenAPI 조회가 실패했습니다 (${response.status}). 기본키, UNIQUE, NOT NULL, 외래키는 미확인입니다.`,
    )
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return unavailable('OpenAPI 응답이 JSON이 아닙니다. 컬럼 타입은 미확인입니다.')
  }

  const schemas = schemasByTable(body)
  const columns = expectedColumns(schemas)
  const found = Object.keys(schemas).length
  return {
    ok: found > 0,
    message:
      found > 0
        ? `OpenAPI에서 테이블 ${found}개의 컬럼 설명을 읽었습니다. 명세에 없는 제약은 미확인입니다.`
        : 'OpenAPI 응답에서 네 테이블 스키마를 찾지 못했습니다. 컬럼 타입은 미확인입니다.',
    columns,
  }
}

interface OpenApiSchema {
  properties?: Record<string, OpenApiProperty>
  required?: unknown
}

interface OpenApiProperty {
  type?: unknown
  format?: unknown
  description?: unknown
}

function expectedColumns(schemas: Record<string, OpenApiSchema>): ColumnReport[] {
  const rows: ColumnReport[] = []
  for (const [table, names] of Object.entries(TABLE_COLUMNS)) {
    const schema = schemas[table]
    if (!schema?.properties) {
      rows.push({
        table,
        column: '(테이블)',
        type: '미확인',
        format: '미확인',
        nullability: '미확인',
        constraints: 'OpenAPI 명세에 이 테이블이 없습니다.',
      })
      continue
    }
    for (const name of names) {
      const property = schema.properties[name]
      if (!property) {
        rows.push({
          table,
          column: name,
          type: '미확인',
          format: '미확인',
          nullability: '미확인',
          constraints: 'OpenAPI 속성 목록에 이 컬럼이 없습니다.',
        })
        continue
      }
      rows.push({
        table,
        column: name,
        type: typeof property.type === 'string' ? property.type : '미확인',
        format: typeof property.format === 'string' ? property.format : '없음',
        nullability: nullability(name, schema.required),
        constraints: constraintText(property.description),
      })
    }
  }
  return rows
}

function schemasByTable(body: unknown): Record<string, OpenApiSchema> {
  const direct = directSchemas(body)
  const found: Record<string, OpenApiSchema> = {}
  for (const table of Object.keys(TABLE_COLUMNS)) {
    const schema = direct[table]
    if (schema?.properties) found[table] = schema
  }
  if (Object.keys(found).length === Object.keys(TABLE_COLUMNS).length) return found

  const visit = (node: unknown) => {
    if (!isRecord(node)) return
    for (const [key, value] of Object.entries(node)) {
      if (
        key in TABLE_COLUMNS &&
        isRecord(value) &&
        isRecord(value.properties) &&
        !found[key]
      ) {
        found[key] = value as OpenApiSchema
      }
      visit(value)
    }
  }
  visit(body)
  return found
}

function directSchemas(body: unknown): Record<string, OpenApiSchema> {
  if (!isRecord(body)) return {}
  const components = isRecord(body.components) ? body.components : null
  const fromComponents =
    components && isRecord(components.schemas) ? components.schemas : null
  const fromDefinitions = isRecord(body.definitions) ? body.definitions : null
  return {
    ...(fromDefinitions ?? {}),
    ...(fromComponents ?? {}),
  } as Record<string, OpenApiSchema>
}

function nullability(name: string, required: unknown): string {
  if (!Array.isArray(required)) return '미확인'
  return required.includes(name) ? 'NOT NULL' : 'NULL 허용'
}

function constraintText(description: unknown): string {
  if (typeof description !== 'string' || description.trim() === '') return '미확인'
  const notes: string[] = []
  if (/primary key/i.test(description)) notes.push('Primary Key')
  const foreignKey = description.match(/Foreign Key to `([^`]+)`/i)
  if (foreignKey) notes.push(`Foreign Key → ${foreignKey[1]}`)
  else if (/foreign key/i.test(description)) notes.push('Foreign Key')
  if (/\bunique\b/i.test(description)) notes.push('UNIQUE')
  return notes.length > 0 ? notes.join(', ') : '미확인'
}

/** OpenAPI를 읽지 못할 때, 조회 조건의 타입 오류로 PostgreSQL 타입 이름만 확인한다. */
async function probeColumnTypes(message: string) {
  const columns = await Promise.all(
    Object.entries(TABLE_COLUMNS).flatMap(([table, names]) =>
      names.map((column) => probeColumn(table, column)),
    ),
  )
  const confirmed = columns.filter((column) => column.type !== '미확인').length
  return {
    ok: confirmed > 0,
    message: `${message} 타입은 데이터를 바꾸지 않는 조회 조건으로 ${confirmed}/${columns.length}개를 확인했습니다.`,
    columns,
  }
}

async function probeColumn(table: string, column: string): Promise<ColumnReport> {
  const { error } = await supabase
    .from(table)
    .select(column)
    .eq(column, 'not-a-valid-typed-value')
    .limit(1)

  if (!error) {
    return {
      table,
      column,
      type: '문자열 (text/varchar 구분은 미확인)',
      format: 'not-uuid',
      nullability: '미확인',
      constraints: '미확인',
    }
  }

  const detail = `${error.message} ${error.details ?? ''}`
  const match = detail.match(/invalid input syntax for type ([^:]+)/i)
  if (match) {
    const pgType = match[1].trim()
    return {
      table,
      column,
      type: pgType,
      format: pgType === 'uuid' ? 'uuid' : pgType,
      nullability: '미확인',
      constraints: '미확인',
    }
  }

  return {
    table,
    column,
    type: '미확인',
    format: '미확인',
    nullability: '미확인',
    constraints: `미확인 (${error.code ?? '코드 없음'} ${error.message})`,
  }
}

function unavailable(message: string) {
  return { ok: false, message, columns: [] as ColumnReport[] }
}

function localCell(key: LocalBackupKey, backup: LocalBackupFile): CountCell {
  const snapshot = backup.keys[key]
  const count = countSnapshot(key, snapshot)
  if (count === null) {
    return errorCell(`자료형을 세지 못했습니다 (${snapshot.jsonType}).`)
  }
  return okCell(count)
}

function okCell(count: number): CountCell {
  return { state: 'ok', count, detail: null }
}

function errorCell(detail: string): CountCell {
  return { state: 'error', count: null, detail }
}

function formatReadError(error: VocabularyReadError) {
  return [error.code, error.message].filter(Boolean).join(' ')
}

function countProgressMap(progress: ProgressByBook) {
  return Object.values(progress).reduce((sum, book) => sum + Object.keys(book).length, 0)
}

function requireText(value: unknown, label: string, findings: Finding[]): string | null {
  if (typeof value !== 'string' || value.trim() === '') {
    findings.push({ level: 'error', message: `${label}가 비어 있거나 문자열이 아닙니다.` })
    return null
  }
  return value
}

function requireStringField(value: unknown, label: string, findings: Finding[]) {
  if (typeof value !== 'string') {
    findings.push({ level: 'error', message: `${label}가 문자열이 아닙니다.` })
  }
}

function isUuid(value: string) {
  return UUID_PATTERN.test(value)
}
