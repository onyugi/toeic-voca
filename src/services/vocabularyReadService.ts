import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type {
  ProgressByBook,
  StudyPositionByBook,
  Word,
  WordBook,
} from '../types/vocabulary'
import {
  progressFromRows,
  studyPositionsFromRows,
  wordBookFromRow,
  wordFromRow,
  type StudyPositionRow,
  type WordBookRow,
  type WordProgressRow,
  type WordRow,
} from './vocabularyMapper'

/**
 * Supabase 읽기 전용 서비스.
 * 기존 localStorage 저장소는 사용하지 않는다.
 * 조회 성공과 빈 결과는 ok: true, 오류는 ok: false로 구분한다.
 */

export interface VocabularyReadError {
  code: string | null
  message: string
  details: string | null
}

export type VocabularyReadResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: VocabularyReadError }

export async function getWordBooks(
  userId: string,
  client: SupabaseClient = supabase,
): Promise<VocabularyReadResult<WordBook[]>> {
  const invalid = invalidUserId(userId)
  if (invalid) return { ok: false, error: invalid }

  const { data, error } = await client
    .from('word_books')
    .select('id, user_id, name, created_at, is_default')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) return failure(error)
  return mapRows((data ?? []) as WordBookRow[], wordBookFromRow)
}

export async function getWords(
  userId: string,
  client: SupabaseClient = supabase,
): Promise<VocabularyReadResult<Word[]>> {
  const invalid = invalidUserId(userId)
  if (invalid) return { ok: false, error: invalid }

  const { data, error } = await client
    .from('words')
    .select(
      'id, user_id, word_book_id, english, korean, part_of_speech, example, example_meaning, created_at',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) return failure(error)
  return mapRows((data ?? []) as WordRow[], wordFromRow)
}

export async function getWordProgress(
  userId: string,
  client: SupabaseClient = supabase,
): Promise<VocabularyReadResult<ProgressByBook>> {
  const invalid = invalidUserId(userId)
  if (invalid) return { ok: false, error: invalid }

  const { data, error } = await client
    .from('word_progress')
    .select('user_id, word_id, word_book_id, is_memorized, updated_at')
    .eq('user_id', userId)

  if (error) return failure(error)
  return mapValue((data ?? []) as WordProgressRow[], progressFromRows)
}

export async function getStudyPositions(
  userId: string,
  client: SupabaseClient = supabase,
): Promise<VocabularyReadResult<StudyPositionByBook>> {
  const invalid = invalidUserId(userId)
  if (invalid) return { ok: false, error: invalid }

  const { data, error } = await client
    .from('study_positions')
    .select('user_id, word_book_id, current_word_id, updated_at')
    .eq('user_id', userId)

  if (error) return failure(error)
  return mapValue((data ?? []) as StudyPositionRow[], studyPositionsFromRows)
}

function invalidUserId(userId: string): VocabularyReadError | null {
  if (typeof userId === 'string' && userId.trim() !== '') return null
  return {
    code: null,
    message: 'userId가 없습니다.',
    details: null,
  }
}

function failure<T>(error: PostgrestError): VocabularyReadResult<T> {
  return {
    ok: false,
    error: {
      code: error.code,
      message: error.message,
      details: error.details,
    },
  }
}

function mapRows<Row, Item>(
  rows: Row[],
  convert: (row: Row) => Item,
): VocabularyReadResult<Item[]> {
  try {
    return { ok: true, data: rows.map(convert) }
  } catch (error) {
    return mappingFailure(error)
  }
}

function mapValue<Row, Item>(
  rows: Row[],
  convert: (rows: Row[]) => Item,
): VocabularyReadResult<Item> {
  try {
    return { ok: true, data: convert(rows) }
  } catch (error) {
    return mappingFailure(error)
  }
}

function mappingFailure<T>(error: unknown): VocabularyReadResult<T> {
  return {
    ok: false,
    error: {
      code: 'MAPPING_ERROR',
      message: error instanceof Error ? error.message : '행 변환에 실패했습니다.',
      details: null,
    },
  }
}
