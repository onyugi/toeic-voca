import { APP_STORAGE_KEYS } from '../storage/appStorage'

/**
 * localStorage 백업.
 * 앱 단어장 키만 읽고, 값을 바꾸거나 지우지 않는다.
 * Supabase 인증 토큰 키는 이 목록에 없으므로 백업에 들어가지 않는다.
 */

export const LOCAL_BACKUP_KEYS = [
  APP_STORAGE_KEYS.wordBooks,
  APP_STORAGE_KEYS.words,
  APP_STORAGE_KEYS.progress,
  APP_STORAGE_KEYS.studyPosition,
  APP_STORAGE_KEYS.legacyProgress,
] as const

export type LocalBackupKey = (typeof LOCAL_BACKUP_KEYS)[number]

export type JsonType =
  | 'absent'
  | 'array'
  | 'object'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'invalid-json'

export interface KeySnapshot {
  present: boolean
  jsonType: JsonType
  value: unknown
}

export interface LocalBackupFile {
  version: 1
  createdAt: string
  userId: string | null
  email: string | null
  keys: Record<LocalBackupKey, KeySnapshot>
}

export function createLocalBackup(user: {
  id: string | null
  email: string | null
}): LocalBackupFile {
  const keys = {} as Record<LocalBackupKey, KeySnapshot>
  for (const key of LOCAL_BACKUP_KEYS) {
    keys[key] = readKey(key)
  }

  return {
    version: 1,
    createdAt: new Date().toISOString(),
    userId: user.id,
    email: user.email,
    keys,
  }
}

/** 백업 파일을 사용자 다운로드로만 저장한다. localStorage는 건드리지 않는다. */
export function downloadLocalBackup(backup: LocalBackupFile) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const stamp = backup.createdAt.replace(/[:.]/g, '-')
  link.href = url
  link.download = `toeic-voca-local-backup-${stamp}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function jsonTypeLabel(type: JsonType) {
  if (type === 'absent') return '없음'
  if (type === 'array') return '배열'
  if (type === 'object') return '객체'
  if (type === 'string') return '문자열'
  if (type === 'number') return '숫자'
  if (type === 'boolean') return '불리언'
  if (type === 'null') return 'null'
  return 'JSON 파싱 실패'
}

/** 개수를 셀 수 없으면 null. 키가 없으면 0. */
export function countSnapshot(key: LocalBackupKey, snapshot: KeySnapshot): number | null {
  if (!snapshot.present) return 0
  if (snapshot.jsonType === 'invalid-json') return null

  if (key === APP_STORAGE_KEYS.wordBooks || key === APP_STORAGE_KEYS.words) {
    return Array.isArray(snapshot.value) ? snapshot.value.length : null
  }

  if (key === APP_STORAGE_KEYS.progress) return countProgress(snapshot.value)
  if (!isRecord(snapshot.value)) return null
  return Object.keys(snapshot.value).length
}

function readKey(key: LocalBackupKey): KeySnapshot {
  const raw = localStorage.getItem(key)
  if (raw === null) {
    return { present: false, jsonType: 'absent', value: null }
  }

  try {
    const value = JSON.parse(raw) as unknown
    return { present: true, jsonType: typeOfJson(value), value }
  } catch {
    return { present: true, jsonType: 'invalid-json', value: raw }
  }
}

function countProgress(value: unknown): number | null {
  if (!isRecord(value)) return null
  let total = 0
  for (const book of Object.values(value)) {
    if (!isRecord(book)) return null
    total += Object.keys(book).length
  }
  return total
}

function typeOfJson(value: unknown): JsonType {
  if (Array.isArray(value)) return 'array'
  if (value === null) return 'null'
  if (typeof value === 'object') return 'object'
  if (typeof value === 'string') return 'string'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  return 'invalid-json'
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
